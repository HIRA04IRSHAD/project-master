# App flow: MessMate

## Screens
| Screen | Purpose | Feature |
|---|---|---|
| Home (today's menu) | See meals and rate dishes inline | F1, F2 |
| Sign in | Google sign-in | F3 |
| Weekly summary | Averages per dish | F4 |

> Changed on 2026-12-09 (D-2): rating moved from a separate **Rate** screen onto the menu card itself.

## Flow
```mermaid
flowchart LR
  Open[Open link] --> Home[Home: today's menu]
  Home -- tap a star, signed out --> SignIn[Sign in with Google]
  SignIn --> Home
  Home -- tap a star, signed in --> Saved[Rating saved inline]
  Home -- committee link --> Summary[Weekly summary]
```

## States per screen
| Screen | Empty | Loading | Error |
|---|---|---|---|
| Home | "Menu not posted yet" | 4 grey card placeholders | "Couldn't load the menu. Pull to retry." |
| Sign in | – | Spinner on the button | "Sign-in failed, try again" |
| Weekly summary | "No ratings this week" | Table placeholder | "Only committee members can see this" |
