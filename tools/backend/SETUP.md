# Backend setup (Wes, about 5 minutes, once)

Do this signed in as **claudebackend0@gmail.com** (use a private/incognito window so your own Google account doesn't get mixed in).

1. Go to https://script.google.com and press **New project**.
2. Click "Untitled project" at the top and rename it **Claude Games backend**.
3. Delete everything in the editor, then paste the whole of `tools/backend/Code.gs` (Claude sends you a link to the raw file). Press the save icon.
4. In the function dropdown next to **Run** pick **setup**, then press **Run**.
   - Google asks for permission: **Review permissions** > pick claudebackend0 > **Advanced** > **Go to Claude Games backend (unsafe)** > **Allow**. ("Unsafe" just means Google hasn't reviewed your own script.)
   - The log at the bottom shows a folder link, a spreadsheet link and a **READ KEY**. Copy the READ KEY.
5. Press **Deploy** (top right) > **New deployment**. Click the gear next to "Select type" > **Web app**.
   - Description: `v1`
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Press **Deploy**, then copy the **Web app URL** (ends in `/exec`).
6. Send Claude the Web app URL and the READ KEY. That's it.

## Later
- **Updating the script:** paste the new code, save, then Deploy > **Manage deployments** > pencil icon > Version: **New version** > Deploy. The URL stays the same. (Don't use "New deployment" again or the URL changes.)
- **Removing a picture:** open Drive > Claude Games backend > captures > the game's folder and delete it. It disappears from the hub within 5 minutes.
- **Approve pictures before they show:** change `AUTO_APPROVE_CAPTURES = true` to `false` and redeploy (see above). New uploads then wait in `captures/_pending`; drag one into its game's folder to approve it.
- **Reading feedback yourself:** open the "Claude Games data" spreadsheet in the same folder. One tab per kind of data, the `summary` tab counts by game.
