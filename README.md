# Planner

- `frontend`: React + Vite, http://localhost:5173
- `backend`: Node + Express + MongoDB, http://localhost:4000

Run each in its own terminal:

    cd frontend
    npm install
    npm run dev

    cd backend
    npm install
    npm run dev

The frontend sends `/api` requests to the deployed backend at https://planner-umber-chi.vercel.app,
both in `npm run dev` (via `vite.config.js`) and on Vercel (via `frontend/vercel.json`).
To use a local backend instead, start the frontend with `API_URL=http://127.0.0.1:4000`.
Configure `backend/.env` with `MONGODB_URI` and `JWT_SECRET` (see `backend/.env.example`).

## Import goals from CSV

The importer requires Python 3 and uses only its standard library. In PowerShell, from the repository root:

```powershell
Copy-Item .\scripts\goals.example.csv "$HOME\planner-goals.csv"
```

Edit that file in Excel or another spreadsheet app, replace the example rows with your goals, and save it as UTF-8 CSV. The columns are:

| Column | Description |
| --- | --- |
| `title` | Goal name (required). |
| `weeks` | Planner week numbers 1–52 (required): for example `1`, `1-52`, or `1,3-5`. |
| `category` | `study` (default), `health`, `money`, `habits`, `travel`, or `others`. `Job / studies` also works. |
| `days` | Leave blank for the whole week, or use `Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`, `Sun`, `weekdays`, or `weekend`. Combine choices with commas. |
| `time` | Leave blank or use `anytime`, `morning`, `evening`, or an hour from `5` to `23` (for example `05:00`). |
| `details` | Optional notes. |

Quote fields containing commas when editing CSV as text, for example `"Mon,Wed"` or `"1,3-5"`; spreadsheet apps handle this when saving CSV. Format the `weeks` column as text to prevent spreadsheets from converting ranges to dates. Each selected day and week becomes a separate goal, as when adding multiple days in the app.

Close the planner on all devices before importing, then run (choose your own year):

```powershell
python .\scripts\import_goals.py --file "$HOME\planner-goals.csv" --year 2027
```

Enter your account email and password in the terminal when prompted; don't put them in the CSV or share them in chat. The script previews the number of goals and asks for confirmation before uploading. It adds goals and preserves existing goals, trips, and leaves. Reload the planner after importing. Importing the same CSV again creates duplicates; if the upload is not confirmed, check your planner before retrying. Do not edit the planner during the import, since concurrent saves can overwrite changes.

The script uses the deployed backend by default. For a local backend, add `--url http://127.0.0.1:4000`. Other server URLs must use HTTPS.
