## Generic MIDI module for Companion

Please visit https://discourse.checkcheckonetwo.com for help, discussions, suggestions, etc.

_Andrew Broughton 2026_

---

### This module supports the following MIDI message types:

- Note On
- Note Off
- Control Change (CC)
- Program Change (PC)
- Aftertouch
- Pitch Wheel
- Channel Pressure
- Sysex
- MIDI Show Control (MSC) send and receive feedback
- MIDI Time Code (receive only)

### MIDI Show Control

Select a destination device ID, command format, and command. The action displays the fields for that command. For example, GO accepts a cue number, list, and path. SET takes a control number and value from 0 to 16383, and FIRE takes a macro number from 0 to 127.

Enter cue identifiers as text such as `12.5`. When targeting a cue, enter the cue number before specifying its list, and the list before specifying its path. For TIMED GO and SET CLOCK, select the frame rate and enter time as `HH:MM:SS:FF` with optional hundredths of a frame, for example `00:00:02:15.50`. SET also accepts an optional transition time.

Enable **Raw Data** for device-specific payloads or an expression-driven command. Select the command in Raw Data mode, then enter ASCII text with `|` between fields or hexadecimal bytes with a `0x` prefix, for example `0x31 0x2E 0x32`. Existing MSC send actions are upgraded to Raw Data mode with their saved command and data.

The boolean MSC feedback matches the most recently received MSC message and can filter by device, format, command, and exact data. The MSC Data Value feedback returns the received data, with optional device, format, and command filters. MSC itself does not define acknowledgements.

### Features:

- MacOS, Windows, Linux Support
- MIDI over LAN via rtpMIDI (Network-MIDI on MacOS)
- Using incoming Midi Timestamp with Action Recorder
- noteStates is kept as an array of booleans laid out as `[channel][note #]` e.g. when a noteon message arrives on channel 1, for note 60 then `$(generic-midi:noteStates)[1][60] == true`. If noteoff (or noteon with velocity = 0) arrives on channel 3, note 50, then `$(generic-midi:noteStates)[3][50] == false`.

### To Do:

- Long Sysex message support
- Filtering of Real-Time messages
- Virtual Ports under Windows?

Thanks to _Julian Waller_ for rewriting node-midi to TS and creating a companion TS template!
