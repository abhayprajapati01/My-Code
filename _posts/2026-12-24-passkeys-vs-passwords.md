---
title: "Stop using passwords: what passkeys are and how to switch in 2 minutes"
description: "Passkeys let you sign in with a fingerprint and can't be phished. How they work, how to set one up on Google, and what happens if you lose your phone."
tags: [passkeys, passwords, security, google, how-to, what-is-passkey, privacy]
seo_title: "Passkeys vs passwords: what is a passkey and how to use it"
keywords: ["passkeys vs passwords", "what is a passkey", "how to set up a passkey on google", "are passkeys safe", "passkey lost phone"]
last_modified_at: 2027-01-01
image: /assets/blog/passkeys-vs-passwords-cover.jpg
image_alt: "A hardware security key"
faq:
  - q: "Are passkeys safer than an OTP?"
    a: "Yes. You can be tricked into reading out an OTP. You can't read out a passkey."
  - q: "Can I still use my password?"
    a: "On most sites, yes. It stays as a backup."
section: tech
---

A **passkey** lets you sign in with your fingerprint, face or screen lock. There's nothing to remember and nothing to type, so there's **nothing for a scammer to steal**.

## Passkey vs password

| | Password | Passkey |
|---|---|---|
| Can you forget it? | Yes | No |
| Can a fake website steal it? | Yes | No |
| Useful to hackers if the site leaks? | Often | No |
| Do you need an OTP? | Usually | Usually not |

## How it works, simply

Your phone creates two matching keys. The website keeps the **public** one. The **private** one never leaves your device or password manager. When you sign in, your phone proves it has the private key, and your fingerprint only unlocks it. The website **never gets your fingerprint**.

A passkey also works only on the real site. On a fake page, it simply won't appear.

## I tested a passkey on a fake website

"It can't be phished" is a big claim, so I checked it. On 1 January 2027 I made two small test sites on my own computer: a "real" one and a copy with a slightly different name. I created a passkey on the real one, then tried to sign in on both.

| What I tried | Result |
|---|---|
| Sign in on the real site | Signed in |
| Sign in on the fake site | Refused. No passkey was offered for that address |
| Fake site pretends to be the real one | Blocked by Chrome with a security error |
| Sign in on the real site again | Signed in |

The third row is the important one. The fake page's code **asked for the real site's passkey by name**, and the browser still said no. It compares the address itself, so it doesn't matter how perfect the copy looks.

With a password, the same trick works, because the person is the one checking the address. People get tired. Browsers don't.

**What this doesn't prove:** it was a small test with a simulated fingerprint reader, in Chrome only. It shows how the address check works. It doesn't mean your account can't be attacked in other ways.

## What a passkey can't protect you from

- **A weak way back in.** If your account can still be reset with a password or an SMS code, a scammer will try that instead. Check your recovery options after adding a passkey.
- **Someone who knows your phone PIN.** Your screen lock opens your passkeys, so don't use 1234 or your birth year.
- **Being talked into paying.** A passkey protects your sign-in. It can't stop you from sending money to a scammer yourself.

## Set one up for Google

1. Go to **myaccount.google.com** and open **Security**.
2. Choose **Passkeys and security keys**.
3. Tap **Create a passkey** and confirm with your screen lock.

Then do the same in your other important accounts. Look for "passkey" under security or sign-in settings.

**Order to follow:** email first, then banking and shopping, then social media. Your email can reset everything else.

## What if I lose my phone?

- Passkeys usually **sync** through Google Password Manager or iCloud Keychain, so a new phone gets them back.
- Keep a **second** passkey on another device.
- Save your account's **backup codes** on paper.

## When it doesn't work

- **No passkey option on your laptop?** Choose "use another device", then scan the QR code with your phone. Keep Bluetooth on, because the two devices check that they're near each other.
- **Changing from Android to iPhone, or the other way?** Your passkeys may not move across by themselves. Sign in on the new phone another way and create a new passkey there **before** you wipe the old one.
- **The site asks for a password anyway?** Some sites add passkeys but still keep the old method. That's normal.

## For sites without passkeys

1. Use a **password manager** and let it create long, random passwords.
2. Never repeat your email password anywhere.
3. Turn on two-step verification with an app, which is safer than SMS.

## Don't do this

Never create a passkey on a **shared or office computer**. Anyone who can unlock it can sign in as you.

## FAQ

**Are passkeys safer than an OTP?**
Yes. You can be tricked into reading out an OTP. You can't read out a passkey.

**Can I still use my password?**
On most sites, yes. It stays as a backup.

*How this was made: the test results are real. Claude, an AI tool, ran the test and helped draft this update.*

---

*More: [Google's passkey help](https://support.google.com/accounts/answer/13548313), [FIDO Alliance](https://fidoalliance.org/passkeys/).*

*Cover photo: [Black YubiKey 06](<https://commons.wikimedia.org/wiki/File:Black_YubiKey_06.jpg>) by Jonathan Molina, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0), via Wikimedia Commons. Cropped.*
