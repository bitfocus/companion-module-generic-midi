import * as node_midi from '@julusian/midi/lazy'
import { EventEmitter } from 'events'
import { MidiMessage, Mtc } from './msgtypes.js'

// RtMidi throws on construction when the host has no MIDI system, e.g. Linux without ALSA
function tryCreate<T>(create: () => T): T | undefined {
	try {
		return create()
	} catch {
		return undefined
	}
}

export function isAvailable(): boolean {
	const input = tryCreate(() => new node_midi.Input())
	input?.destroy()
	return input !== undefined
}

export class Input extends EventEmitter {
	private _input
	private _smpte: number[]
	public name: string

	constructor(name: string, virtual?: boolean) {
		super()
		this._smpte = []
		this.name = name
		this._input = tryCreate(() => new node_midi.Input())
		if (!this._input) return

		this._input.ignoreTypes(false, false, false) // Allow all message types
		const inputPortNumberedNames: string[] = getInputs()

		if (virtual) {
			this._input.openVirtualPort(name)
		} else {
			const numInputs = this._input.getPortCount()
			for (let i = 0; i < numInputs; i++) {
				if (name === inputPortNumberedNames[i]) {
					try {
						this._input.openPort(i)
					} catch (err) {
						console.log(`Error opening port ${name}.\nError: ${err}`)
					}
				}
			}
		}

		this._input.on('message', (deltaTime: number, bytes: number[]): void => {
			// not dealing with sysex chunks longer than the buffer ATM

			const msg = MidiMessage.parseMessage(bytes)
			if (msg === undefined) return
			this.emit('message', deltaTime, msg)
			if (msg.id == 'mtc') {
				this.parseMtc(msg as Mtc)
			}
		})
	}

	close(): void {
		this._input?.closePort()
		this._input?.destroy()
	}

	isPortOpen(): boolean {
		return this._input?.isPortOpen() ?? false
	}

	parseMtc(data: Mtc): void {
		const FRAME_RATES = [24, 25, 29.97, 30]
		const byteNumber: number = data.type
		let value: number = data.value
		let smpteFrameRate: number

		this._smpte[byteNumber] = value

		// Check if we have 8 complete messages. If this._smpte[0] is undefined, then we started in the middle!
		if (byteNumber === 7 && typeof this._smpte[0] === 'number') {
			const bits: number[] = []
			for (let i = 3; i >= 0; i--) {
				const bit = value & (1 << i) ? 1 : 0
				bits.push(bit)
			}
			value = bits[3]
			smpteFrameRate = FRAME_RATES[(bits[1] << 1) + bits[2]]
			this._smpte[byteNumber] = value

			const smpte = this._smpte
			const smpteFormatted =
				((smpte[7] << 4) + smpte[6]).toString().padStart(2, '0') +
				':' +
				((smpte[5] << 4) + smpte[4]).toString().padStart(2, '0') +
				':' +
				((smpte[3] << 4) + smpte[2]).toString().padStart(2, '0') +
				'.' +
				((smpte[1] << 4) + smpte[0]).toString().padStart(2, '0')
			this.emit('smpte', {
				smpte: smpteFormatted,
				smpteFR: smpteFrameRate,
			})
		}
	}
}

export class Output {
	private _output
	public name: string

	constructor(name: string, virtual?: boolean) {
		this.name = name
		this._output = tryCreate(() => new node_midi.Output())
		if (!this._output) return

		const outputPortNumberedNames: string[] = getOutputs()

		if (virtual) {
			this._output.openVirtualPort(name)
		} else {
			const numOutputs = this._output.getPortCount()
			for (let i = 0; i < numOutputs; i++) {
				if (name === outputPortNumberedNames[i]) {
					try {
						this._output.openPort(i)
					} catch (err) {
						console.log(`Error opening port ${name}.\nError: ${err}`)
					}
				}
			}
		}
	}

	close(): void {
		this._output?.closePort()
		this._output?.destroy()
	}

	isPortOpen(): boolean {
		return this._output?.isPortOpen() ?? false
	}

	send(msg: MidiMessage): void {
		this._output?.sendMessage(msg.bytes)
	}
}

// utilities
export function getInputs(): string[] {
	const input = tryCreate(() => new node_midi.Input())
	if (!input) return []

	const inputs: string[] = []
	for (let i = 0; i < input.getPortCount(); i++) {
		let counter = 0
		const portName = input.getPortName(i)
		let numberedPortName = portName
		while (inputs.includes(numberedPortName)) {
			counter++
			numberedPortName += ` ${counter}`
		}
		inputs.push(numberedPortName)
	}
	input.closePort()
	return inputs
}

export function getOutputs(): string[] {
	const output = tryCreate(() => new node_midi.Output())
	if (!output) return []

	const outputs: string[] = []
	for (let i = 0; i < output.getPortCount(); i++) {
		let counter = 0
		const portName = output.getPortName(i)
		let numberedPortName = portName
		while (outputs.includes(numberedPortName)) {
			counter++
			numberedPortName += ` ${counter}`
		}
		outputs.push(numberedPortName)
	}
	output.closePort()
	return outputs
}
