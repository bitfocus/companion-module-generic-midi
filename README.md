# companion-module-generic-midi

A MIDI Module to allow standard MIDI messages to be sent to and received from Companion v3
v2.2.1

Please visit http://discourse.checkcheckonetwo.com for help, discussions, suggestions, etc.

_Andrew Broughton, 2025_

Supported MIDI Commands:

- Note On
- Note Off
- Control Change
- Program Change
- Aftertouch
- Channel Pressure
- Pitch Wheel
- Sysex
- MIDI Show Control (MSC)
- MIDI Time code (receive only)

---

**REVISION HISTORY**

### 2.2.3

- Avoid crash and improve error messaging on computers without a usable MIDI system

#### 2.2.2

- Add additional parameters for MSC commands

#### 2.2.1

- Add MIDI Show Control (MSC) sending, incoming message feedback, and variables

#### 2.1.1

- Make sure that noteon with velocity = 0 is seen as noteoff for noteStates

#### 2.1.0

- Added `noteStates[channel][note]` module variable

#### 2.0.0

- Re-write to update to API 2
- Selectable support for Auto-Create Variables (no longer needed in API2)

#### 1.4.1

- Add checking for situations where a value is blank while "Auto Create Variable" is selected in a feedback or trigger

#### 1.4.0

- Add option to send midi messages over time and specify curve

#### 1.3.3

- Add config setting to choose to use MIDI TimeStamp for Action Recorder
- Variable support for all action and feedback parameters
- New Variables for last incoming message
- Channel and PC offset correction
- Update to Node 22
- Cleanup Actions and Feedbacks

  1.2.1 Fix Variable handling for SysEx messages

  1.2.0 Add support for MIDI Timestamp with Action Recorder

  1.1.8 Error handling for badly behaved devices

  1.1.7 Ignore unsupported commands, bug fix for MTC

  1.1.5 Add "Last Message Received" Variable

  1.1.4 Ignore Real-Time Messages

  1.1.3 Keep only last MIDI message per type in Recorder

  1.1.2 Remove Virtual Ports

  1.1.1 Initial Release

---

See [HELP.md](./companion/HELP.md)
