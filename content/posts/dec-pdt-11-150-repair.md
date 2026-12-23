---
title: "DEC PDT-11/150 Repair and Booting RT-11"
slug: "dec-pdt-11-150-repair"
date: "2026-12-23"
draft: false
tags: ["DEC","PDP-11"]
description: "This time I have a DEC PDT-11/150 on the bench. I had no 8-inch disks to boot it from, so I had a fairly good idea of what it was going to do when I turned it on. Unfortunately, I couldn't get it to do that either."
cover: "/content/images/pdt-1db1370b.jpg"
---

I don't think I have ever been quite so pleased to see a disk read error.

This time I have a DEC PDT-11/150 on the bench. I had no 8-inch disks to boot it from, so I had a fairly good idea of what it was going to do when I turned it on. Unfortunately, I couldn't get it to do that either.

## Initial Testing

In NORMAL mode I had the power light and LED 2. LED 2 is actually quite useful. The PDT is waiting for you to type `@@` so it can work out what baud rate you're using.

With the switch on the back set to TEST I could get the following out of it.

```text
SCRATCH FLOPPY INSTALLED? N

EIA LOOP BACK TEST? N
```

And that was it.

At this point I was reasonably happy that the processor was working. There is a slight problem with that assumption. Which processor?

There are two 8085s in the PDT in addition to the LSI-11. One looks after the I/O and the other lives on the RXT11 disk controller. The I/O 8085 can ask me both of those questions even if the PDP-11 is dead.

What I should have got next was a six-digit number followed by an `@`. Once I had the `@` prompt I could use the LSI-11’s built-in debugger (ODT) to examine memory and run programs. I had to get that far first.

## One Bus Transaction

Having checked the four phases of the clock, reset and the various power supplies, I connected the logic analyser to the Intelligence Module.

![PDT-1-150_wires.jpg](/content/images/pdt-1-150-wires-2174d84a.jpg)

There are 16 multiplexed address and data lines, WDAL00 through WDAL15. I had 16 channels on the logic analyser. This worked out quite nicely until I wanted to know which was the address and which was the data.

I put together a little decoder for [All Logic](https://github.com/Doukeyi-X/ALL-LOGIC) so I could at least see the value on the bus in octal. I ended up pinching some of the address lines to look at the control signals.

As it turned out, I didn't have a lot of bus transactions to decode. I had one.

```text
WSYNC   asserted
WDIN    asserted
WREPLY  asserted
FDIN    asserted
WSYNC   released
WDIN    released
FDIN    released
WREPLY  released
```

![logic_capture.png](/content/images/logic-capture-eea9afcf.png)

This is the Fast Data In cycle. On power-up the LSI-11 needs to determine whether to go to the bootstrap at 173000 or enter ODT. For this particular transaction I only needed four of the 16 data lines.

```text
WDAL00    BTEST L
WDAL01    BTEST H
WDAL02    TERR
WDAL03    Ground
```

I could change the state of BTEST with the switch on the back and see it on the bus. I had a reply and the cycle completed. So where was the next bus request?

I took two more channels and had a look at the outputs of the function decoder. IFCLR L pulsed about 2.57 µs before WSYNC and IFSET L pulsed about 3 µs after FDIN went away. There was still activity on the microinstruction bus.

I was now contemplating how I was going to capture and decode the microinstruction bus. About this time I decided I didn't particularly need to know which microinstruction it was stuck on. I wanted a working PDP-11.

## Replacing the MICROM

I had an M7270 (LSI-11/2) I could borrow parts from. The only slight issue with this was that I had absolutely no idea if it worked either.

![M7270.jpg](/content/images/m7270-b8b6099b.jpg)

For anyone trying to identify these, the two MICROMs on my board are marked as follows.

```text
3007D    23-002B5
3010D    23-001B5
```

I replaced the 23-001B5 and turned it back on.

```text
Read error

Type start unit number (0 or 1):
```

It works!

I could now get into ODT and have a look at the bootstrap ROM.

```text
@173000/000167
173002/174774
173004/000445
173006/054633
```

I had also managed to get the machine to the point I had expected to be at when I first turned it on. I needed an 8-inch floppy disk.

## Booting RT-11 Without a Floppy Disk

One of the nice things about this particular PDT is that it has all six DB25 connectors fitted. In addition to the console, printer and modem there are three more serial ports for terminals.

[Lee Gleason](https://rsx11.blogspot.com/2022/05/pdt-11150-and-tu58.html) had already done some work getting a TU58 emulator working on a PDT-11/150. The particularly useful bit of information is the address of Cluster Terminal 1.

```text
                    CSR       RX Vector    TX Vector
Cluster Terminal 1  176500       300          304
TU58                176500       300          304
```

As far as the standard RT-11 DD handler is concerned, there is a serial interface exactly where it expects to find one.

I connected a second USB to RS-232 adaptor to Terminal 1. The console stayed on COM6 with PDP11GUI and I ran [Don North's TU58 emulator](https://github.com/AK6DN/tu58em) on COM9. One thing to watch with the terminal ports is that pin 20 on the DB25 needs to be asserted.

The bootstrap is 31 words long. The first instruction sets Terminal 1 to 2400 baud, 8 data bits, no parity and one stop bit.

```text
002000  012737 005014 177420    MOV #5014,@#177420
```

It then sends two bytes, 010 and 000 octal, to request the boot block from unit 0. It reads 512 bytes into memory starting at 0 and executes my favourite part of the bootstrap.

```text
002074  005007                  CLR PC
```

To test this, I used a disk image with a small program in the first block. It adds up all 256 words, including itself, checks the result is zero and prints a message.

```text
@2000G
PDT TU58 BOOT OK

000052
@
```

I now had a PDP-11 capable of loading a program to tell me it was capable of loading a program.

The next step was to get RT-11SJ V5.3 onto a 256 KiB TU58 image. I used a small selection of files from an RL02 distribution and a DD boot block. I mounted the image on the PC with the following command.

```powershell
.\tu58em.exe -n -v -p 9 -s 2400 -w .\rt11tu58.dsk
```

Back on the PDT, another `2000G` and I had RT-11 running.

<!-- Photo suggestion: RT-11 running on the real PDT, preferably with a directory listing. -->

It was unusably slow.

At 2400 baud you can transfer at best 240 bytes a second. DIR.SAV on this disk is 19 blocks. That's a little over 40 seconds just to load the program to tell you what's on the disk.

Changing the baud rate is a matter of changing one word at 002002. I did get the little test program to run at 4800 baud, which was encouraging. I tried 9600 as well. In the end I couldn't get anything above 2400 to work reliably.

## Running the Diagnostics

Having gone to all the effort of getting RT-11 to boot, I ended up loading the diagnostics directly into memory using [PDP11GUI](https://retrocmp.com/pdp-11/pdp11gui).

I used three programs from an [XXDP+ RL02 image](https://bitsavers.trailing-edge.com/bits/DEC/pdp11/Diagnostics/Hard_Disk/).

- **VKAAC0** – LSI-11 basic instruction test
- **VKADC0** – LSI-11 traps test
- **VKDAD0** – PDT-11/150 system exerciser

I used a modified copy of VKAAC0 which halts after one pass. Both the instruction and trap tests passed. I was particularly interested in the third program as it's written specifically for this machine.

```text
@200G
CVKDAD  PDT-11/150 SYSTEM EXERCISER

SWR = 000000  NEW = 010000

DEVM = 000017  NEW = 101417

SERIAL NO. =   NEW = 1
    30K MEMORY PRESENT
EIS-FIS OPTION NOT PRESENT
DX0 TESTING DROPPED
DX1 TESTING DROPPED
PRINTER TESTING DROPPED
PRINTER NOT PRESENT
```

For future reference, 010000 enables the progress reports. The device map took a little more working out. The values below are all octal.

```text
100000    Drop the printer test
001000    Drop drive 1
000400    Drop drive 0
000017    Internal loopback on the modem and three cluster ports
------
101417
```

The 30K is in words, so I have 60 KB of RAM. A little further down the listing I got the following.

```text
MEM TESTS DONE

PASS #      1
SERIAL NO. = 1
CLK HUNG
ERROR # ERR PC
000032  006026
```

Having spent quite a bit of time looking at clocks with the oscilloscope, I was quite pleased to find I could fix this one with a switch.

On the Peripheral Module, S1-2 needs to be **OFF** to turn the line time clock **ON**. With the clock enabled all three diagnostics passed.

## What's Next?

I'd quite like to try the drives. The PDT needs preformatted single-sided, single-density 8-inch disks. The standard RXT11 interface will happily let you write a sector, provided somebody has already put the sector headers on the disk.

Longer term I'd like to build an emulator for the entire RXT11 controller.

In the meantime I can boot RT-11. I just need to decide how badly I want a directory listing.

## Useful Links

- [DEC PDT-11/150 Technical Manual](https://www.bitsavers.org/pdf/dec/pdp11/pdt11/PDT_11_150_Technical_Manual_Apr80.pdf) – Fast Data In, function switches and the system exerciser
- [DEC PDT-11/150 User Guide](https://bitsavers.trailing-edge.com/pdf/dec/pdp11/pdt11/PDT_11_150_User_Guide_Mar80.pdf) – serial port addresses and disk controller registers
- [RT-11 V4.0 Release Notes, section 4.1.6](https://www.bitsavers.org/pdf/dec/pdp11/rt11/v4.0_Mar80/1a/AA-5286C-TC_RT-11_4.0_Release_Notes_Mar80.pdf#page=44) – diskette compatibility
- [Don North's XXDP directory utility](https://github.com/AK6DN/xxdpdir) – extracting the individual diagnostics

