export interface MscMessage {
	deviceId: number
	commandFormat: number
	command: number
	data: number[]
}

export const MSC_FORMATS = [
	{ id: 0x01, label: 'Lighting (General)' },
	{ id: 0x02, label: 'Moving Lights' },
	{ id: 0x03, label: 'Colour Changers' },
	{ id: 0x04, label: 'Strobes' },
	{ id: 0x05, label: 'Lasers' },
	{ id: 0x06, label: 'Chasers' },
	{ id: 0x10, label: 'Sound (General)' },
	{ id: 0x11, label: 'Music' },
	{ id: 0x12, label: 'CD Players' },
	{ id: 0x13, label: 'EPROM Playback' },
	{ id: 0x14, label: 'Audio Tape Machines' },
	{ id: 0x15, label: 'Intercoms' },
	{ id: 0x16, label: 'Amplifiers' },
	{ id: 0x17, label: 'Audio Effects Devices' },
	{ id: 0x18, label: 'Equalisers' },
	{ id: 0x20, label: 'Machinery (General)' },
	{ id: 0x21, label: 'Rigging' },
	{ id: 0x22, label: 'Flys' },
	{ id: 0x23, label: 'Lifts' },
	{ id: 0x24, label: 'Turntables' },
	{ id: 0x25, label: 'Trusses' },
	{ id: 0x26, label: 'Robots' },
	{ id: 0x27, label: 'Animation' },
	{ id: 0x28, label: 'Floats' },
	{ id: 0x29, label: 'Breakaways' },
	{ id: 0x2a, label: 'Barges' },
	{ id: 0x30, label: 'Video (General)' },
	{ id: 0x31, label: 'Video Tape Machines' },
	{ id: 0x32, label: 'Video Cassette Machines' },
	{ id: 0x33, label: 'Video Disc Players' },
	{ id: 0x34, label: 'Video Switchers' },
	{ id: 0x35, label: 'Video Effects' },
	{ id: 0x36, label: 'Video Character Generators' },
	{ id: 0x37, label: 'Video Still Stores' },
	{ id: 0x38, label: 'Video Monitors' },
	{ id: 0x40, label: 'Projection (General)' },
	{ id: 0x41, label: 'Film Projectors' },
	{ id: 0x42, label: 'Slide Projectors' },
	{ id: 0x43, label: 'Video Projectors' },
	{ id: 0x44, label: 'Dissolvers' },
	{ id: 0x45, label: 'Shutter Controls' },
	{ id: 0x50, label: 'Process Control (General)' },
	{ id: 0x51, label: 'Hydraulic Oil' },
	{ id: 0x52, label: 'Water' },
	{ id: 0x53, label: 'CO2' },
	{ id: 0x54, label: 'Compressed Air' },
	{ id: 0x55, label: 'Natural Gas' },
	{ id: 0x56, label: 'Fog' },
	{ id: 0x57, label: 'Smoke' },
	{ id: 0x58, label: 'Cracked Haze' },
	{ id: 0x60, label: 'Pyro (General)' },
	{ id: 0x61, label: 'Fireworks' },
	{ id: 0x62, label: 'Explosions' },
	{ id: 0x63, label: 'Flame' },
	{ id: 0x64, label: 'Smoke Pots' },
	{ id: 0x7f, label: 'All Types' },
]

interface MscCommand {
	id: number
	label: string
	cue?: 'address' | 'requiredAddress' | 'list' | 'requiredList' | 'requiredPath'
	time?: 'required' | 'optional'
	control?: 'generic' | 'macro'
}

export const MSC_COMMANDS: readonly MscCommand[] = [
	{ id: 0x01, label: 'GO', cue: 'address' },
	{ id: 0x02, label: 'STOP', cue: 'address' },
	{ id: 0x03, label: 'RESUME', cue: 'address' },
	{ id: 0x04, label: 'TIMED GO', cue: 'address', time: 'required' },
	{ id: 0x05, label: 'LOAD', cue: 'requiredAddress' },
	{ id: 0x06, label: 'SET', control: 'generic', time: 'optional' },
	{ id: 0x07, label: 'FIRE', control: 'macro' },
	{ id: 0x08, label: 'ALL OFF' },
	{ id: 0x09, label: 'RESTORE' },
	{ id: 0x0a, label: 'RESET' },
	{ id: 0x0b, label: 'GO OFF', cue: 'address' },
	{ id: 0x10, label: 'GO / JAM CLOCK', cue: 'address' },
	{ id: 0x11, label: 'STANDBY +', cue: 'list' },
	{ id: 0x12, label: 'STANDBY -', cue: 'list' },
	{ id: 0x13, label: 'SEQUENCE +', cue: 'list' },
	{ id: 0x14, label: 'SEQUENCE -', cue: 'list' },
	{ id: 0x15, label: 'START CLOCK', cue: 'list' },
	{ id: 0x16, label: 'STOP CLOCK', cue: 'list' },
	{ id: 0x17, label: 'ZERO CLOCK', cue: 'list' },
	{ id: 0x18, label: 'SET CLOCK', time: 'required', cue: 'list' },
	{ id: 0x19, label: 'MTC CHASE ON', cue: 'list' },
	{ id: 0x1a, label: 'MTC CHASE OFF', cue: 'list' },
	{ id: 0x1b, label: 'OPEN CUE LIST', cue: 'requiredList' },
	{ id: 0x1c, label: 'CLOSE CUE LIST', cue: 'requiredList' },
	{ id: 0x1d, label: 'OPEN CUE PATH', cue: 'requiredPath' },
	{ id: 0x1e, label: 'CLOSE CUE PATH', cue: 'requiredPath' },
]

export const MSC_FRAME_RATES = [
	{ id: 0, label: '24 fps', frames: 24 },
	{ id: 1, label: '25 fps', frames: 25 },
	{ id: 2, label: '29.97 fps (drop-frame)', frames: 30 },
	{ id: 3, label: '30 fps (non-drop-frame)', frames: 30 },
]

function readMscInteger(value: unknown, maximum: number): number | undefined {
	const number = typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value) : value
	if (typeof number !== 'number' || !Number.isInteger(number) || number < 0 || number > maximum) return undefined
	return number
}

function encodeMscTime(input: string, frameRate: unknown): number[] | undefined {
	const parts = /^(\d{2}):(\d{2}):(\d{2}):(\d{2})(?:\.(\d{2}))?$/.exec(input)
	const rateId = readMscInteger(frameRate, 3)
	const rate = MSC_FRAME_RATES.find(({ id }) => id === rateId)
	if (!parts || !rate) return undefined
	const hours = Number(parts[1])
	const minutes = Number(parts[2])
	const seconds = Number(parts[3])
	const frames = Number(parts[4])
	const subframes = Number(parts[5] ?? 0)
	if (hours > 23 || minutes > 59 || seconds > 59 || frames >= rate.frames) return undefined
	return [(rate.id << 5) | hours, minutes, seconds, frames, subframes]
}

export function encodeMscCommandData(commandId: number, options: Readonly<Record<string, unknown>>): number[] | string {
	const command = MSC_COMMANDS.find(({ id }) => id === commandId)
	if (!command) return 'Select a supported MSC command or enable Raw Data.'
	const data: number[] = []

	if (command.control === 'generic') {
		const control = readMscInteger(options.controlNumber, 16383)
		const value = readMscInteger(options.controlValue, 16383)
		if (control === undefined || value === undefined)
			return 'Control Number and Control Value must be integers from 0 to 16383.'
		data.push(control & 0x7f, control >> 7, value & 0x7f, value >> 7)
	}
	if (command.control === 'macro') {
		const macro = readMscInteger(options.macroNumber, 127)
		if (macro === undefined) return 'Macro Number must be an integer from 0 to 127.'
		data.push(macro)
	}

	if (command.time) {
		const time = typeof options.mscTime === 'string' ? options.mscTime.trim() : ''
		if (time || command.time === 'required') {
			const bytes = encodeMscTime(time, options.frameRate)
			if (!bytes) return 'Enter a valid time as HH:MM:SS:FF or HH:MM:SS:FF.ss for the selected frame rate.'
			data.push(...bytes)
		}
	}

	const fieldLabels = { cueNumber: 'Cue Number', cueList: 'Cue List', cuePath: 'Cue Path' }
	const fields: (keyof typeof fieldLabels)[] = []
	switch (command.cue) {
		case 'address':
		case 'requiredAddress':
			fields.push('cueNumber', 'cueList', 'cuePath')
			break
		case 'list':
		case 'requiredList':
			fields.push('cueList')
			break
		case 'requiredPath':
			fields.push('cuePath')
			break
	}
	const cueParts: string[] = []
	let missingField: string | undefined
	for (const field of fields) {
		const input = options[field]
		const label = fieldLabels[field]
		if (input != null && typeof input !== 'string' && typeof input !== 'number') {
			return `${label} must be a cue identifier using digits and periods.`
		}
		const value = String(input ?? '').trim()
		if (!value) {
			missingField ??= label
			continue
		}
		if (missingField) return `${label} requires ${missingField}.`
		if (!/^\d+(?:\.\d+)*\.?$/.test(value)) return `${label} must be a cue identifier using digits and periods.`
		cueParts.push(value)
	}
	if (command.cue?.startsWith('required') && cueParts.length === 0) return `${missingField} is required.`
	return data.concat(encodeMscTextFields(cueParts))
}

export function formatMscLogMessage(message: MscMessage): string {
	const formatLabel = MSC_FORMATS.find((format) => format.id === message.commandFormat)?.label ?? 'Unknown'
	const commandLabel = MSC_COMMANDS.find((command) => command.id === message.command)?.label ?? 'Unknown'
	const hex = (value: number): string => `0x${value.toString(16).padStart(2, '0')}`
	const data = message.data.length ? `, data: ${formatMscData(message.data)}` : ''
	return `msc Message, device: ${message.deviceId} (${hex(message.deviceId)}), format: ${formatLabel} (${hex(message.commandFormat)}), command: ${commandLabel} (${hex(message.command)})${data}`
}

export function parseMsc(bytes: number[]): MscMessage | undefined {
	if (bytes.length < 7 || bytes[0] !== 0xf0 || bytes[1] !== 0x7f || bytes[3] !== 0x02 || bytes.at(-1) !== 0xf7)
		return undefined
	const payload = bytes.slice(2, -1)
	if (payload.some((b) => !Number.isInteger(b) || b < 0 || b > 0x7f)) return undefined
	return { deviceId: bytes[2], commandFormat: bytes[4], command: bytes[5], data: bytes.slice(6, -1) }
}

export function encodeMsc(
	deviceId: number,
	commandFormat: number,
	command: number,
	data: number[],
): number[] | undefined {
	if (![deviceId, commandFormat, command].every((n) => Number.isInteger(n) && n >= 0 && n <= 0x7f)) return undefined
	// Format 0 and command 0 are reserved for MSC extension levels, so leave them
	// available for callers to provide extension bytes in the data field.
	if (data.length + 7 > 128) return undefined
	if (data.some((b) => !Number.isInteger(b) || b < 0 || b > 0x7f)) return undefined
	return [0xf0, 0x7f, deviceId, 0x02, commandFormat, command, ...data, 0xf7]
}

export function parseMscData(input: string): number[] | undefined {
	const text = input.trim()
	if (!text) return []
	const values = text.split(/[\s,]+/)
	const isHex = values.every((v) => /^(?:0x)?[0-9a-f]{1,2}$/i.test(v)) && values.some((v) => /^0x/i.test(v))
	if (isHex) return values.map((v) => Number.parseInt(v.replace(/^0x/i, ''), 16))
	return encodeMscTextFields(text.split('|'))
}

function encodeMscTextFields(fields: string[]): number[] {
	return fields.flatMap((part, index) => {
		const bytes = Array.from(part, (char) => char.charCodeAt(0))
		return index < fields.length - 1 ? [...bytes, 0] : bytes
	})
}

export function formatMscData(data: number[]): string {
	return data
		.map((b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : `0x${b.toString(16).padStart(2, '0')}`))
		.join(' ')
}
