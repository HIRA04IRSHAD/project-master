# Project Blueprint

A Claude Code skill that takes you from a raw project idea to a finished project you can explain: 8 short planning docs, a task list, a build log, and an honest poster, post pictures and LinkedIn post.

**[See the live demo](https://hira04irshad.github.io/project-master/)** (a sample project, read-only)

![The dashboard showing a project's ten stages](project-blueprint/docs/screenshots/dashboard-light.png)

## Is it an app?

No, it is a **skill**: a folder of instructions and small scripts that [Claude Code](https://claude.com/claude-code) reads. You use it by chatting in Claude Code. The dashboard is a small web page that runs only on your own computer.

## What you need

- Claude Code, installed and signed in
- Node.js 18 or newer (check with `node --version`)
- Git, or use **Code > Download ZIP** on this page

There is nothing to `npm install`.

## Set it up

### Windows (PowerShell)

```powershell
git clone https://github.com/HIRA04IRSHAD/project-master
cd project-master
New-Item -ItemType Directory -Force "$env:USERPROFILE\.claude\skills" | Out-Null
Copy-Item -Recurse -Force project-blueprint "$env:USERPROFILE\.claude\skills\"
```

### macOS or Linux

```bash
git clone https://github.com/HIRA04IRSHAD/project-master
cd project-master
mkdir -p ~/.claude/skills
cp -R project-blueprint ~/.claude/skills/
```

Close Claude Code and open it again so it finds the skill.

**Check it worked:** `SKILL.md` should now be at `.claude/skills/project-blueprint/SKILL.md` in your home folder.

## Start your first project

1. Make an empty folder for your project and open Claude Code in it.
2. Type `/project-blueprint`, or say "help me plan my project".
3. Answer one question at a time. Each question comes with suggested answers.
4. Lock each doc when you are happy with it. You can change your mind later: the old choice is kept, and docs that depend on it are marked stale.
5. Build from the task list, then finish with the poster, the post pictures and the post.

It works for three kinds of project: **apps**, **ML or data projects**, and **research analysis**.

## Pictures for your post

At the end you get a poster and up to six more pictures for your LinkedIn post: your results, how you planned it, where you changed your mind, problems you solved, how much you did, and what you learned. Each one is made only from your project's own files, so a picture with nothing true to show is left out. Open the dashboard's **Showcase** tab and click **Download all (ZIP)**, or download them one by one.

![Six post pictures made from the sample project](project-blueprint/docs/screenshots/post-pictures.png)

## Open the dashboard

Claude offers to start it. To start it yourself, run this from your project folder:

**Windows (PowerShell)**

```powershell
node "$env:USERPROFILE\.claude\skills\project-blueprint\scripts\blueprint.js" serve
```

**macOS or Linux**

```bash
node ~/.claude/skills/project-blueprint/scripts/blueprint.js serve
```

Then open the address it prints, usually `http://127.0.0.1:4321`. Press Ctrl+C to stop it.

To look around first, open the sample project from this repo's folder:

```bash
node project-blueprint/scripts/blueprint.js serve --dir sample-project
```

## Use it in Codex or Antigravity

The skill is written for Claude Code, but OpenAI's Codex and Google's Antigravity read the same kind of skill folder. These steps follow their docs ([Codex](https://learn.chatgpt.com/docs/build-skills.md), [Antigravity](https://antigravity.google/docs/skills)) and have **not been tested in either tool yet**.

1. From the `project-master` folder, copy the skill into `.agents/skills` in your home folder.

   **Windows (PowerShell)**

   ```powershell
   New-Item -ItemType Directory -Force "$env:USERPROFILE\.agents\skills" | Out-Null
   Copy-Item -Recurse -Force project-blueprint "$env:USERPROFILE\.agents\skills\"
   ```

   **macOS or Linux**

   ```bash
   mkdir -p ~/.agents/skills
   cp -R project-blueprint ~/.agents/skills/
   ```

2. Close the tool and open it again.
3. Start the skill in your project folder: type `$project-blueprint` in Codex, or `/project-blueprint` in Antigravity.

To open the dashboard yourself, use the commands above with `.agents` in place of `.claude`.

It does not work in the ChatGPT or Gemini chat websites, because the skill has to save files and run Node.js on your computer.

## If something goes wrong

| What you see | What to do |
|---|---|
| `/project-blueprint` isn't found | Check that `SKILL.md` is directly inside `skills/project-blueprint`, not one folder deeper, then restart Claude Code |
| `node` is not recognized | Install Node.js 18 or newer, then open a new terminal |
| The dashboard says there is no project | Run the command from the folder that contains `.blueprint/`, or add `--dir <folder>` |
| The page won't load | Use the exact address printed in the terminal; the port changes if 4321 is busy |

## Used on a real project

[Brick Kiln Finder India](https://github.com/HIRA04IRSHAD/brick-kiln-india), an ML project that finds brick kilns in satellite images, was planned with this skill. Its docs are in that repo's `.blueprint/` folder.

## More

Commands, privacy notes and tests are in the [skill's own README](project-blueprint/README.md).
