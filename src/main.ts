import { InstanceBase, InstanceStatus } from '@companion-module/base'
import type { InstanceTypes, SomeCompanionConfigField } from '@companion-module/base'
import { GetConfigFields, type ModuleConfig } from './config.js'
import { UpdateVariableDefinitions, HandleMidiIndicators, UpdateLastMsg } from './variables.js'
import { UpgradeScripts } from './upgrades.js'
import { UpdateActions } from './actions.js'
import { UpdateFeedbacks } from './feedbacks.js'
import { UpdatePresets } from './presets.js'
import * as midi from './midi/midi.js'
import { MidiMessage } from './midi/msgtypes.js'
import type { midiVars } from './variables.js'
import { formatMscLogMessage, parseMsc, type MscMessage } from './midi/msc.js'

interface ModuleTypes extends InstanceTypes {
	config: ModuleConfig
	secrets: undefined
	variables: midiVars
}

export interface DataStoreEntry {
	key: number
	val: number
}

export default class ModuleInstance extends InstanceBase<ModuleTypes> {
	config!: ModuleConfig // Setup in init()
	midiInput!: midi.Input
	midiOutput!: midi.Output
	dataStore!: Map<number, number>
	isRecordingActions!: boolean
	noteStates: boolean[][] = []
	lastMsc: MscMessage | undefined

	constructor(internal: unknown) {
		super(internal)
	}

	async init(config: ModuleConfig): Promise<void> {
		this.config = config
		this.dataStore = new Map()

		this.updateActions()
		this.updateFeedbacks()
		this.updatePresets()
		this.updateVariableDefinitions()
		await this.configUpdated(config)
	}

	// When module gets deleted
	async destroy(): Promise<void> {
		this.midiInput?.close()
		this.midiOutput?.close()
		this.log('debug', `${this.id} destroyed`)
	}

	async configUpdated(config: ModuleConfig): Promise<void> {
		const autoCreateVarsChanged = this.config?.autoCreateVars !== config.autoCreateVars
		this.config = config
		if (autoCreateVarsChanged) this.updateFeedbacks()
		this.config.inPortIsVirtual = false // delete if Virtual ports ever get supported by Windows
		this.config.outPortIsVirtual = false
		const inPortName = this.config.inPortIsVirtual ? this.config.inPortVirtualName : this.config.inPortName
		const outPortName = this.config.outPortIsVirtual ? this.config.outPortVirtualName : this.config.outPortName
		this.log(
			'debug',
			`Available MIDI Inputs: ${JSON.stringify(midi.getInputs())}\n\tSelected MIDI Input:  ${inPortName}`,
		)
		this.log(
			'debug',
			`Available MIDI Outputs: ${JSON.stringify(midi.getOutputs())}\n\tSelected MIDI Output: ${outPortName}`,
		)
		this.log('debug', '')
		if (this.midiInput) this.midiInput.close()
		if (this.midiOutput) this.midiOutput.close()
		this.midiInput = new midi.Input(inPortName, this.config.inPortIsVirtual)
		this.midiOutput = new midi.Output(outPortName, this.config.outPortIsVirtual)
		const midiInStatus = this.config.inPortIsVirtual || this.midiInput.isPortOpen()
		const midiOutStatus = this.config.outPortIsVirtual || this.midiOutput.isPortOpen()
		this.log('info', `Selected In  Port "${this.midiInput.name}" is ${midiInStatus ? '' : 'NOT '}Open.`)
		this.log('info', `Selected Out Port "${this.midiOutput.name}" is ${midiOutStatus ? '' : 'NOT '}Open.`)
		this.updateStatus(InstanceStatus.Disconnected)
		if (!midiInStatus && midiOutStatus) this.updateStatus(InstanceStatus.BadConfig, 'MIDI In Port not open')
		if (midiInStatus && !midiOutStatus) this.updateStatus(InstanceStatus.BadConfig, 'MIDI Out Port not open')
		if (midiInStatus && midiOutStatus) this.updateStatus(InstanceStatus.Ok)
		if (!midi.isAvailable()) {
			this.updateStatus(InstanceStatus.UnknownError, 'MIDI is not available on this machine')
		}

		this.start()
	}

	// Return config fields for web config
	getConfigFields(): SomeCompanionConfigField[] {
		return GetConfigFields()
	}
	updateActions(): void {
		UpdateActions(this)
	}

	updateFeedbacks(): void {
		UpdateFeedbacks(this)
	}

	updatePresets(): void {
		UpdatePresets(this)
	}

	updateVariableDefinitions(): void {
		UpdateVariableDefinitions(this)
	}

	// The main loop
	start(): void {
		this.log('debug', '\nEntering *main*\n')

		this.midiInput.on('smpte', (args: { smpte: string; smpteFR: number }) => {
			this.setVariableValues({
				smpte: args.smpte,
				smpteFR: args.smpteFR,
			})
		})
		this.midiInput.on('message', (deltaTime: number, msg: MidiMessage) => {
			let parsedMsc: MscMessage | undefined
			if (msg.id === 'sysex') {
				parsedMsc = parseMsc(msg.bytes)
				if (parsedMsc) {
					this.lastMsc = parsedMsc
					this.setVariableValues({
						mscDeviceId: parsedMsc.deviceId,
						mscCommandFormat: parsedMsc.commandFormat,
						mscCommand: parsedMsc.command,
						mscData: parsedMsc.data.map((b) => `0x${b.toString(16).padStart(2, '0')}`).join(' '),
						mscMessage: formatMscSummary(parsedMsc),
					})
					this.checkFeedbacks('msc')
				}
			}
			if (msg.id !== 'mtc') {
				const logMessage = parsedMsc ? formatMscLogMessage(parsedMsc) : msg
				this.log(
					'debug',
					`[${deltaTime.toFixed(2).padStart(6, '0')}] Received: ${logMessage} from "${this.midiInput.name}"`,
				)
				this.addToDataStore(msg)
				if (this.isRecordingActions) this.addToActionRecording(deltaTime, msg)
			}
			HandleMidiIndicators(this, 'midiIn')
		})
	}

	addToDataStore(msg: MidiMessage): void {
		const data: DataStoreEntry = this.getValFromMsg(msg)
		if (data.key > 0) {
			UpdateLastMsg(this, msg, data.val)
			this.dataStore.set(data.key, data.val)
			this.checkAllFeedbacks()
		}
	}

	getFromDataStore(msg: MidiMessage): number | undefined {
		const data: DataStoreEntry = this.getValFromMsg(msg)
		if (data.key > 0) {
			return this.dataStore.get(data.key)
		}
		return undefined
	}

	getValFromMsg(msg: MidiMessage): DataStoreEntry {
		let lastIndex: number = msg.bytes.length - 1
		let parsedKey = 0
		let parsedVal = 0
		// val is last byte, key is all bytes up to the last
		// e.g. [0x90, 0x60, 0x7F]: key = 0x9060, val = 0x7F
		if (lastIndex >= 0 && msg.status < 0xf0) {
			if (msg.id == 'pitch') {
				parsedVal = msg.args.value ?? 0
				lastIndex--
			} else {
				parsedVal = msg.bytes[lastIndex]
			}
			for (let i = 0; i < lastIndex; i++) {
				parsedKey += msg.bytes[i] << ((lastIndex - i - 1) << 3)
			}
			if (parsedKey == 0) parsedKey = parsedVal
		}
		return { key: parsedKey, val: parsedVal }
	}

	// Track whether actions are being recorded
	handleStartStopRecordActions(isRecording: boolean): void {
		this.isRecordingActions = isRecording
	}

	// Add a command to the Action Recorder
	addToActionRecording(deltaTime: number, msg: MidiMessage): void {
		const args = { ...msg.args }
		if (msg.id === 'sysex' && args.bytes) {
			args.bytes = args.bytes.map((byte) => `0x${byte.toString(16).padStart(2, '0')}`) as unknown as number[]
		}
		let uniqueId = `${msg.id} ${this.getValFromMsg(msg).key}`
		if (this.config.useTimeStamp) {
			deltaTime = Math.round(deltaTime * 1000)
			uniqueId = ''
		} else {
			deltaTime = 0
		}
		this.recordAction(
			{
				actionId: msg.id,
				options: args,
				delay: deltaTime,
			},
			uniqueId, // uniqueId to stop duplicates when not using TimeStamp
		)
	}
}

function formatMscSummary(message: MscMessage): string {
	return `Device ${message.deviceId}, format 0x${message.commandFormat.toString(16)}, command 0x${message.command.toString(16)}: ${message.data
		.map((b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : `0x${b.toString(16).padStart(2, '0')}`))
		.join(' ')}`
}

export { UpgradeScripts }
