import ModuleInstance from './main.js'
import type { CompanionActionDefinition, CompanionActionDefinitions } from '@companion-module/base'
import { HandleMidiIndicators } from './variables.js'
import { MidiMessage } from './midi/msgtypes.js'
import { midiMsgTypes, createOptions } from './operations.js'
import {
	encodeMsc,
	encodeMscCommandData,
	formatMscLogMessage,
	MSC_COMMANDS,
	MSC_FORMATS,
	MSC_FRAME_RATES,
	parseMsc,
	parseMscData,
} from './midi/msc.js'

const mscCommandChoices = MSC_COMMANDS.map(({ id, label }) => ({
	id,
	label: `${label} (0x${id.toString(16).padStart(2, '0')})`,
}))

function mscCommandVisibility(matches: (command: (typeof MSC_COMMANDS)[number]) => boolean): string {
	const commands = MSC_COMMANDS.filter(matches).map(({ id }) => `$(options:structuredCommand) == ${id}`)
	return `!$(options:rawData) && (${commands.join(' || ')})`
}

export function UpdateActions(self: ModuleInstance): void {
	self.setVariableValues({ midiOut: false })

	const actions: CompanionActionDefinitions = {}
	for (const action of midiMsgTypes) {
		const newAction: CompanionActionDefinition = {
			name: String(action.label),
			options: createOptions([], action),
			callback: async (event): Promise<void> => {
				const opts = JSON.parse(JSON.stringify(event.options))

				if (!self.config.outPortIsVirtual && !self.midiOutput.isPortOpen()) {
					self.log('error', `Output Port "${self.midiOutput.name}" not open!`)
					return
				}

				if (action.id == 'sysex') {
					const parsedSysex = String(opts[action.valId] ?? '')
					const bytes = parsedSysex
						.trim()
						.split(/[\s,]+/)
						.filter(Boolean)
						.map((n: string) => (/^0x/i.test(n) ? Number.parseInt(n.slice(2), 16) : Number(n)))
					if (
						bytes.some((byte: number) => !Number.isInteger(byte) || byte < 0 || byte > 255) ||
						bytes[0] !== 0xf0 ||
						bytes.at(-1) !== 0xf7
					) {
						self.log(
							'warn',
							'Invalid SysEx message. Bytes must be integers from 0 to 255 and start with F0 and end with F7.',
						)
						return
					}
					opts.bytes = bytes
				}

				if (opts.relValue) {
					opts[action.valId] = Number(opts.varValue)
					if (!Number.isFinite(opts[action.valId])) {
						self.log('warn', 'Invalid relative MIDI value')
						return
					}
				}

				let msg = MidiMessage.parseMessage(undefined, { id: action.id, ...opts })
				if (!msg) return
				if (opts.relValue) {
					const val = self.getFromDataStore(msg)
					if (val === undefined) {
						self.log('info', 'Relative value not sent. Current value from device is needed!')
						return
					}
					opts[action.valId] = val + Number(opts[action.valId] * 1)
				}

				if (opts.sendOverTime) {
					// Handle sending over time
					const durationMs = opts.time * 1000
					const curve = opts.curve
					const tickMs = 15

					let start = 0
					if (opts.relValue) {
						start = self.getFromDataStore(msg) ?? 0
					} else {
						start = Number(opts.timeStartValue)
					}

					let end = Number(opts[action.valId] * 1)

					//ensure end value is within bounds
					if (end < 0) {
						end = 0
					} else if (end > 127) {
						end = 127
					}

					//if start > end, swap them
					if (start > end) {
						//;[start, end] = [end, start]
					}

					const t0 = Date.now()
					let last = -1

					interface EaseFunctions {
						[key: string]: (x: number) => number
					}

					const easeFunctions: EaseFunctions = {
						linear: (x: number): number => x,
						easeIn: (x: number): number => x * x,
						easeOut: (x: number): number => 1 - (1 - x) * (1 - x),
						easeInOut: (x: number): number => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
					}
					const ease: (x: number) => number = easeFunctions[curve as string] || ((x: number): number => x)

					const timer = setInterval(() => {
						const elapsed = Date.now() - t0
						const u = Math.min(1, elapsed / durationMs)
						const val = Math.round(start + (end - start) * ease(u))

						if (val !== last) {
							opts[action.valId] = val
							msg = MidiMessage.parseMessage(undefined, { id: action.id, ...opts })
							self.log('debug', `Sending:  ${msg} to "${self.midiOutput.name}"`)
							if (msg) self.midiOutput.send(msg)
							HandleMidiIndicators(self, 'midiOut')
							last = val
						}
						if (u >= 1) clearInterval(timer)
					}, tickMs)
				} else {
					msg = MidiMessage.parseMessage(undefined, { id: action.id, ...opts })
					if (!msg) return
					self.log('debug', `Sending:  ${msg} to "${self.midiOutput.name}"`)
					self.midiOutput.send(msg)
					HandleMidiIndicators(self, 'midiOut')
				}
			},
		}

		if (action.id != 'sysex') {
			const valueOption = newAction.options.at(-1)
			if (valueOption) valueOption.isVisibleExpression = '!$(options:relValue)'
			newAction.options.push(
				{
					id: 'varValue',
					type: 'number',
					label: action.valLabel,
					default: 0,
					min: -action.valMax,
					max: action.valMax,
					isVisibleExpression: '!!$(options:relValue)',
				},
				{
					id: 'relText',
					type: 'static-text',
					label: '** NOTE **',
					value: 'Relative will only work after a value has been sent from the device!',
					isVisibleExpression: '$(options:relValue)',
				},
				{
					id: 'relValue',
					type: 'checkbox',
					label: 'Relative',
					default: false,
					disableAutoExpression: true,
				},
			)

			//over time features - time in seconds, curve type (linear, ease in, ease out, ease in/out)
			newAction.options.push(
				{
					id: 'sendOverTime',
					type: 'checkbox',
					label: 'Send Over Time',
					default: false,
					disableAutoExpression: true,
				},
				{
					id: 'timeStartValue',
					type: 'number',
					label: 'Start Value',
					default: 0,
					min: 0,
					max: 127,
					isVisibleExpression: '!!$(options:sendOverTime) && !$(options:relValue)',
				},
				{
					id: 'time',
					type: 'number',
					label: 'Time (seconds)',
					default: 1,
					min: 0,
					max: 600,
					isVisibleExpression: '$(options:sendOverTime)',
				},
				{
					id: 'curve',
					type: 'dropdown',
					label: 'Curve Type',
					default: 'linear',
					choices: [
						{ label: 'Linear', id: 'linear' },
						{ label: 'Ease In', id: 'easeIn' },
						{ label: 'Ease Out', id: 'easeOut' },
						{ label: 'Ease In/Out', id: 'easeInOut' },
					],
					isVisibleExpression: '$(options:sendOverTime)',
				},
			)
		}

		actions[action.id] = newAction
	}

	actions['msc'] = {
		name: 'MIDI Show Control (MSC)',
		options: [
			{
				id: 'deviceId',
				type: 'number',
				label: 'Destination Device ID (0–127; 127 = all-call)',
				default: 127,
				min: 0,
				max: 127,
			},
			{
				id: 'commandFormat',
				type: 'dropdown',
				label: 'Command Format',
				default: 0x10,
				choices: MSC_FORMATS.map((format) => ({
					id: format.id,
					label: `${format.label} (0x${format.id.toString(16).padStart(2, '0')})`,
				})),
			},
			{
				id: 'rawData',
				type: 'checkbox',
				label: 'Raw Data',
				default: false,
				disableAutoExpression: true,
			},
			{
				id: 'structuredCommand',
				type: 'dropdown',
				label: 'Command',
				default: 0x01,
				choices: mscCommandChoices,
				disableAutoExpression: true,
				isVisibleExpression: '!$(options:rawData)',
			},
			{
				id: 'command',
				type: 'dropdown',
				label: 'Command',
				default: 0x01,
				choices: mscCommandChoices,
				isVisibleExpression: '$(options:rawData)',
			},
			{
				id: 'data',
				type: 'textinput',
				label: 'Data (ASCII; use | between fields, or enter hex bytes)',
				default: '',
				useVariables: true,
				isVisibleExpression: '$(options:rawData)',
			},
			{
				id: 'controlNumber',
				type: 'number',
				label: 'Control Number',
				default: 0,
				min: 0,
				max: 16383,
				isVisibleExpression: mscCommandVisibility(({ control }) => control === 'generic'),
			},
			{
				id: 'controlValue',
				type: 'number',
				label: 'Control Value',
				default: 0,
				min: 0,
				max: 16383,
				isVisibleExpression: mscCommandVisibility(({ control }) => control === 'generic'),
			},
			{
				id: 'macroNumber',
				type: 'number',
				label: 'Macro Number',
				default: 0,
				min: 0,
				max: 127,
				isVisibleExpression: mscCommandVisibility(({ control }) => control === 'macro'),
			},
			{
				id: 'mscTime',
				type: 'textinput',
				label: 'Time (HH:MM:SS:FF.ss)',
				tooltip: 'Subframes (.ss) are optional. Leave blank to omit the transition time for SET.',
				default: '',
				useVariables: true,
				isVisibleExpression: mscCommandVisibility(({ time }) => !!time),
			},
			{
				id: 'frameRate',
				type: 'dropdown',
				label: 'Frame Rate',
				default: 3,
				choices: MSC_FRAME_RATES.map(({ id, label }) => ({ id, label })),
				isVisibleExpression: mscCommandVisibility(({ time }) => !!time),
			},
			{
				id: 'cueNumber',
				type: 'textinput',
				label: 'Cue Number',
				tooltip: 'Required for LOAD or when specifying a cue list for a cue.',
				default: '',
				useVariables: true,
				isVisibleExpression: mscCommandVisibility(({ cue }) => cue === 'address' || cue === 'requiredAddress'),
			},
			{
				id: 'cueList',
				type: 'textinput',
				label: 'Cue List',
				tooltip: 'Required when opening or closing a cue list, or when specifying a cue path for a cue.',
				default: '',
				useVariables: true,
				isVisibleExpression: mscCommandVisibility(({ cue }) => !!cue && cue !== 'requiredPath'),
			},
			{
				id: 'cuePath',
				type: 'textinput',
				label: 'Cue Path',
				tooltip: 'Required when opening or closing a cue path.',
				default: '',
				useVariables: true,
				isVisibleExpression: mscCommandVisibility(
					({ cue }) => cue === 'address' || cue === 'requiredAddress' || cue === 'requiredPath',
				),
			},
		],
		callback: async (event): Promise<void> => {
			if (!self.config.outPortIsVirtual && !self.midiOutput.isPortOpen()) {
				self.log('error', `Output Port "${self.midiOutput.name}" not open!`)
				return
			}
			const options = event.options
			const useRawData =
				options.rawData === true || (options.rawData === undefined && options.structuredCommand === undefined)
			const command = Number(useRawData ? options.command : options.structuredCommand)
			const data = useRawData
				? parseMscData(typeof options.data === 'string' ? options.data : '')
				: encodeMscCommandData(command, options)
			if (typeof data === 'string') {
				self.log('warn', `Invalid MSC message. ${data}`)
				return
			}
			const msg = data && encodeMsc(Number(options.deviceId), Number(options.commandFormat), command, data)
			if (!msg) {
				self.log(
					'warn',
					'Invalid MSC message. Check the device, format, command, and data (maximum message length is 128 bytes).',
				)
				return
			}
			const midiMessage = MidiMessage.parseMessage(undefined, { id: 'sysex', bytes: msg })
			if (!midiMessage) return
			const parsedMsc = parseMsc(msg)
			self.log(
				'debug',
				`Sending:  ${parsedMsc ? formatMscLogMessage(parsedMsc) : midiMessage} to "${self.midiOutput.name}"`,
			)
			self.midiOutput.send(midiMessage)
			HandleMidiIndicators(self, 'midiOut')
		},
	}

	self.setActionDefinitions(actions)
}
