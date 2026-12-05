---
title: Why I Bricked My System Six Times Before Linux Finally Clicked
description: The first time I installed Kali Linux, I was 15 and thought sudo apt install hacker-tools would turn me into Elliot Alderson.
pubDate: 2025-12-20
updatedDate: 2026-02-03
draft: false
---
The first time I installed Kali Linux, I was 15 and thought `sudo apt install hacker-tools` would turn me into Elliot Alderson. I found out immediately after trying to do anything remotely "hackerish" that this was not the case.

I had some coding experience, and right around this time, I started my software development degree. I began on Windows, but within a month, I switched to Linux. Initially, it was a mess—I had very little idea what I was doing. But after a few weeks of distro-hopping hell, I landed on something I actually liked: Ubuntu Budgie.

It was fine. Better than Windows, at least. My dev setup (VS Code, Laravel, later Wagtail) ran smoother, terminals didn't crash, and I could actually *see* what the system was doing. I convinced myself this was freedom.

But like most "easy" Linux distros and Desktop Environments, you don't really own the system. You’re managing a dashboard built on top of it. With big, clunky DEs come dependencies and layers of abstraction that require days of research to fully understand. You think you have control, but you don't.

## The Dunning-Kruger Crash

I used Budgie for the better half of a year until the Dunning-Kruger effect kicked in. I thought I was ready for a new challenge.

I decided to try Qtile. A tiling window manager written in Python—perfect timing, since Wagtail had me writing Python daily. How hard could it be?

Hard enough that I bricked my installation three times in one weekend. Not "I broke the config" bricked. "I corrupted the system Python interpreter and my package manager committed suicide" bricked. The third time, I reinstalled from scratch at 3 AM on a school day, muttering "I am the captain now" at my terminal.

The learning curve wasn't a curve. It was a wall. But here's the neurodivergent superpower: when I hyperfocus on a system, I *consume* it. I read the Qtile source code. I learned the guts of X11 vs Wayland. I built a config I knew the ins and outs of. Finally, I was in complete control.

## Control as Catharsis

For an autistic brain that craves predictability, tiling WMs are catharsis. Every window spawns exactly where it should. No animations wasting my attention (or at least very pretty, quick ones). No mystery processes. The computer becomes a deterministic system I can trust.

## The Unholy Trinity

Here's where the Linux zealots stop reading: I run three operating systems daily.

**Windows on my Desktop:** Strictly for gaming and multimedia. Some anti-cheat simply won't run on Linux, and proprietary NVIDIA drivers still like to fight with Wayland. I spent weekends wrestling with Wine (both the substance and the tool) and Proton, but sometimes the compromise is just booting Windows. I do other stuff on this too, but I'm actively trying to migrate away.

**macOS on my Work MacBook Pro:** My company issued me a MacBook. Surprisingly, it doesn't suck. The M2 chip is efficient, the terminal is Unix, and the sleep/wake reliability beats any Linux laptop I've owned. But it's also a surveillance device that reports to Apple's servers, runs proprietary firmware, and locks you into their services. I use it because I have to. The mental separation is clean: the MacBook is a work tool I don't own or control. My personal projects stay on Linux.

**Arch Linux on my Laptop:** My brain externalized. Hyprland, Doom Emacs—everything local, everything I understand. This is the only machine I actually *trust*.

## The Price of Autonomy

I wasn't always this privacy-focused. I used to think people who covered their webcams were paranoid. I ran Windows as my daily driver, used a single Gmail account for everything, and thought "I have nothing to hide" was a valid argument.

My views evolved as I watched the tech I loved get weaponized. And here's the honest part I'm still negotiating: my next phone will probably be an iPhone. The hardware is solid, and Apple's privacy marketing is effective. Is it actually private? Doubtful. Is it less surveillance-heavy than Android? Probably not. But it's a trade-off between convenience, security updates, and my exhaustion with de-Googling Android custom ROMs.

The iPad temptation is real, too. For reading, for sketching, for the walled garden that just works. I haven't decided yet. The negotiation continues.

I run Arch with Hyprland not because I'm a ricer (though r/unixporn is a guilty pleasure) and not to prove I'm a "power user." I run it because, after all this time, I finally understand what I'm running.

When you install Arch, you start with a black screen and a blinking cursor. You *choose* every package. I know exactly what is running and exactly why it is running. To me, knowing what happens to every piece of data on my device is the only thing that matters.

My journey isn't over. I still break things. I still troubleshoot errors at 3 AM. I still negotiate with myself about how much convenience I'm willing to trade for autonomy.

But now, when my system breaks, I know whose fault it is: probably mine. And that's exactly how I want it.
