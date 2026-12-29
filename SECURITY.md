# Security policy

## Supported versions

Security fixes go into the newest release. Please update before reporting, and
check whether the problem is still there.

| Version | Supported |
| --- | --- |
| Latest release | Yes |
| Anything older | No |

## Reporting a vulnerability

**Do not open a public issue for a security problem.** Use GitHub's private
reporting instead: on the repository's **Security** tab, choose **Report a
vulnerability**. Include what you found, the steps to reproduce it, the version and
platform, and what an attacker could do with it.

You can expect an acknowledgement within a week. We will keep you informed while it
is fixed and credit you in the release notes, unless you would rather not be named.

## What counts

FormTools runs on your own machine, so the things that matter most are the ways
something outside it could get in:

- **The engine** binds to loopback (127.0.0.1) and answers only requests whose host
  and origin are this computer's own window and agents. Anything that makes it
  reachable from another machine, or from a web page in your browser. Requests that
  change anything are accepted only from the formtools window, which holds a key the
  engine makes fresh each time it starts; agents come in through the MCP endpoint.
- **The terminal dock and Claude Code tabs**: anything that lets a web page, a file or
  an MCP client open or drive a terminal, which only you are meant to do.
- **MCP tools**: anything that lets an agent reach further than the tools describe.
  A program outside formtools (an AI agent, the command line, a stdio bridge) is
  asked about in the formtools window before any tool that is not read-only runs,
  unless you chose Allowed in Settings, Integration, Outside agents; under Blocked
  those tools are refused for every agent, the Chat and agent tabs inside formtools
  included. Only the window can change that choice. Anything that
  runs such a tool without your answer, or changes the choice from outside the
  window, counts.
- **Language model provider keys**: kept in the system keychain, or, where none
  answers, in an AES-GCM sealed file readable only by you whose key sits in your
  user config folder; on Android the file is sealed with a key the Android Keystore
  holds. Anything that writes a key in plain text, logs it, hands it to another
  program or sends it anywhere but its provider's own address counts.
- **The Android app**: it can be given All files access
  (`MANAGE_EXTERNAL_STORAGE`), which lets formtools read, change, rename and
  delete files anywhere in shared storage, SD cards and USB drives. It is off until
  you turn it on in Android's settings, nothing is asked at start, and you can turn
  it off there again. The engine answers only the app's own window, reading
  included. Outside agents are asked about in that window before any tool that
  touches files, reading ones included. Other Form apps signed with the same key
  can connect to the engine, and so reach what formtools can reach. What the
  Assistant reads goes to the provider you chose. Files from other apps are taken
  only as `content:` addresses, and copies are size limited. Anything that lets
  any other app read the engine or get its key, lets an outside agent touch files
  without your answer, or reaches files without the access you gave, counts.
- **Remote Help** is done by `formremote`, a separate program from formai-binaries;
  the engine itself still answers this computer only. Anything that installs or
  starts a program that does not match its record, starts sharing or answers a
  question without a person in the window, lets an agent or a web page read the
  address, the code or the picture, or keeps a session going after Stop or after
  formtools closed, counts.
- **Files**: reading, extracting or converting a file or archive in a way that writes
  outside where it should, and moving to the trash anything it should refuse.
- **Desktop utilities** that change system settings, such as the hosts file and
  environment variables: anything that changes them without you asking.

Bugs that need someone to already control your machine, or to run a modified build
of FormTools, are ordinary bugs: please open an issue for those.
