# DeComplieMe

**Can you explain the code you ship?** [DeComplieMe](https://decompileme.netlify.app/) has 500 code comprehension challenges across 11 skills. All 500 challenges are available in JavaScript, Python, C, C++, Java and TypeScript. Each language has 125 challenges in each practice mode.

## Open the site

Use Node.js 22.13 or newer. Run `npm run dev` from the DeComplieMe folder and open [DeComplieMe on localhost](http://127.0.0.1:5173/). The local server needs no package installation. Keep it running during practice.

Visitors can read the cover, [How it works](http://127.0.0.1:5173/#how-it-works), Community, contact and policies without signing in. Direct links to the daily quest, challenges or progress show sign-in first. Opening [index.html](index.html) as a file only previews public pages. Use the provided server to test authentication. Never serve the repository root with a generic static server.

## Launch on Netlify without buying a domain

Use the [default Netlify address](https://docs.netlify.com/manage/domains/domains-fundamentals/understand-domains/) for the first release. Choose a site name that is available. You can add a domain to this same project later and keep its account store. Check [Netlify usage](https://www.netlify.com/pricing/) while sharing the site with testers.

1. **Verify a sender.** Create a [Brevo account](https://www.brevo.com/) and [verify an email address you control](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email). Use DeComplieMe as the sender name. A dedicated mailbox for this project is ideal. Request a [Brevo API key](https://help.brevo.com/hc/en-us/articles/40159485019794-Create-and-manage-your-API-keys) and keep it private. For free mailbox addresses, [Brevo can substitute a sending domain](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders). Test delivery before inviting users.
2. **Link the project.** With Node.js 24 and internet access, run the following in the project folder. Complete sign-in in your own browser. Choose your personal team and a free project name. For an existing Netlify project use `npx --package=netlify-cli netlify link` in place of `sites:create`. [Netlify CLI project commands](https://cli.netlify.com/commands/sites/)

   ```sh
   npx --package=netlify-cli netlify login
   npx --package=netlify-cli netlify sites:create
   ```

3. **Add the server settings.** In the Netlify project open **Project configuration → Environment variables**. Make these variables available to production [Functions](https://docs.netlify.com/build/functions/environment-variables/). Mark credentials as secret. The two optional administrator settings go together. Set them before opening registration if you want to reserve a username.

   | Name | Value |
   | --- | --- |
   | `BREVO_API_KEY` | Your private Brevo API key |
   | `DECOMPLIEME_EMAIL_FROM` | The verified email address alone |
   | `DECOMPLIEME_ADMIN_USERNAME` | Optional. The site owner's new or existing username |
   | `DECOMPLIEME_ADMIN_EMAIL` | Optional. The private inbox that must verify this username |

4. **Turn on feedback.** Under **Forms**, [enable form detection](https://docs.netlify.com/manage/forms/setup/#enable-form-detection). In the project folder run `npm run deploy`. It tests, builds, installs the Netlify adapter, then publishes the site and its account function. A static folder upload alone cannot run sign-in or save progress. Keep `.env` and `.decomplieme-data/` private.
5. **Activate the optional admin account.** A new user can choose **Create account** with the reserved username and email, verify the signup code and set a private passphrase. For an existing username, follow [Activate an existing account](#activate-an-existing-account). After confirming access to the dashboard, remove the two invitation variables and redeploy. The hosted role persists. The desktop administrator remains local.
6. **Before announcing the URL**, sign up using a separate learner inbox, solve a challenge, sign out, and check progress in another browser. Check that a learner cannot open `#admin`. Submit a short test message and look for it under **Forms → decomplieme-feedback**. If a site still offers an email draft, review form detection and redeploy.

### Activate an existing account

1. In the correct Netlify project, set `DECOMPLIEME_ADMIN_USERNAME` to the existing login username and `DECOMPLIEME_ADMIN_EMAIL` to the owner's private inbox. Use the exact variable names above. Make both available to production Functions, leave the email provider configured and redeploy.
2. Reload the [admin page](https://decompileme.netlify.app/#admin) and sign in. If **Activate admin access** is missing, check the username under **Your account**, the production variable names and the most recent published deploy. The nickname displayed in the profile can differ from the username.
3. Enter the current account passphrase and select **Email me an admin code**. Use the latest code in the same tab within ten minutes. Choose **Verify and open dashboard**. The site preserves progress and replaces all other sessions with a new admin session.
4. Remove only the two admin invitation variables and redeploy. Sign back in to confirm the role was saved. Keep the account and account store intact.

### Local signup and future domain

For local testing, copy [.env.example](.env.example) to `.env` if needed. Enter the sender address and one email API key in that file. Restart `npm run dev`. Signup is paused without a configured sender. Existing accounts can sign in. Verification codes are never displayed by the site.

After you buy a domain, [add it to this Netlify project](https://docs.netlify.com/manage/domains/manage-domains/assign-a-domain-to-your-site-app/). You can authenticate it in Brevo or switch to a [verified Resend sender](https://resend.com/docs/add-a-domain). To switch, remove `BREVO_API_KEY`, set `RESEND_API_KEY` and update `DECOMPLIEME_EMAIL_FROM`. Brevo takes precedence when both keys are present. Redeploy after changing settings. Sign in again on the new domain.

New sites use the `decomplieme-accounts` Netlify Blobs store. If your Netlify site already has learners, set the optional `DECOMPLIEME_ACCOUNT_STORE` variable to that site's existing store name before deploying. This keeps saved progress available after a name change. Users will need to sign in again because the session cookie name has changed.

### Get the homepage into Google Search

1. In Netlify, set [production visibility](https://docs.netlify.com/manage/security/secure-access-to-sites/project-visibility/) to **Public**. Open [the homepage](https://decompileme.netlify.app/) in a signed-out browser to check that the introduction appears.
2. In [Google Search Console](https://search.google.com/search-console/welcome), add `https://decompileme.netlify.app/` as a **URL prefix** property. Choose [HTML tag verification](https://support.google.com/webmasters/answer/9008080?hl=en) and copy the entire meta tag.
3. Open Netlify **Project configuration → Developer settings → Post processing → Snippet injection**. [Add a snippet](https://docs.netlify.com/build/post-processing/snippet-injection/) before `</head>`, paste the tag and save. Return to Search Console, click **Verify** and keep the tag installed.
4. In [URL Inspection](https://support.google.com/webmasters/answer/9012289?hl=en), enter the homepage URL and run **Test live URL**. If Google can access the page, select **Request indexing**. Under **Sitemaps**, submit [sitemap.xml](https://decompileme.netlify.app/sitemap.xml) after the updated build goes live.

The sitemap lists the public homepage. Links like `#contact` open sections of the same document. Netlify's [URL build variable](https://docs.netlify.com/build/configure-builds/environment-variables/) updates the canonical link, site metadata and sitemap addresses if you add a custom domain. Verify the new address in Search Console after the switch.

### Accounts

Registration is for adults. Choose a username and a unique passphrase of 15–128 characters. Store them in a password manager. Existing users keep their current credentials. Email verification applies to new signups and admin invitations. Email recovery is unavailable.

A code expires after ten minutes, is single use and allows five guesses. A replacement cancels the previous code. The server limits requests to one per minute and five per hour per address. It stores hashes and send times for verification and rate limiting, and prunes expired records on subsequent attempts. The account keeps the verification timestamp. DeComplieMe sends the address and code to [Brevo](https://developers.brevo.com/docs/send-a-transactional-email) or [Resend](https://resend.com/docs/api-reference/emails/send-email) for delivery. Neither is saved in the account record.

The local server saves account records in the private, ignored `.decomplieme-data/` directory. Never upload that folder. Netlify Functions use a separate [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) store, so local test accounts do not transfer to the deployed site. The server hashes passphrases with [scrypt](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt) and stores digests of random session tokens. Sessions expire after seven days. A signed-in user can permanently delete their account after confirming their passphrase.

### Local administration

Run `npm run dev`, open [Admin sign-in](http://127.0.0.1:5173/#admin) and use your local administrator credentials. You can reopen the dashboard from the profile menu. Under **Your account → Change passphrase**, enter your current passphrase and a new one of 15–128 characters. This ends every session for that account.

The dashboard lets you pause or reopen registration, post a message for signed-in users and choose today's quest. The quest follows each learner's preferred language. The usual rotation resumes the next day. You can search accounts, check progress totals, end active sessions and suspend or restore learners. Suspending preserves progress and requires a fresh sign-in after access is restored. Announcements and settings update for learners on reload or when they return to the tab.

For a fresh local installation, run `node tools/create-admin.mjs YOUR_USERNAME` in the project folder and enter a unique passphrase at the hidden prompts. Local provisioning accepts 12–128 characters and requires a new username. It creates a private record without sending email. Local registration creates learner accounts. Each management action requires [server-side authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html). Local administrators can sign in only on the local development server. Keep the private data folder out of deployments and choose separate credentials for any hosted service.

### Security checks before launch

Use the [20-point security checklist](SECURITY-CHECKLIST.md) when reviewing a release. The server accepts usernames of 3–24 ASCII letters, digits or underscores and compares them without regard to case. Sign-in, passphrase changes and account deletion share a budget of five password checks per username in a rolling minute, including successful checks. Excess requests receive HTTP 429 and a retry interval. This is separate from limits on verification codes and the [Netlify request limit](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/).

The account endpoint accepts only documented JSON fields, with a 64 KiB body limit. It checks the session owner before progress changes and marks account responses private and non-cacheable. Signup emails verify an address during registration. Subsequent sign-ins use a username and passphrase.

DeComplieMe uses opaque session cookies and a JSON API. SAML, Microsoft sign-in, GraphQL, JWTs, SQL views, XML parsing and WebSockets are outside the current stack. Confirm HTTP/2 protection, proxy handling, caching and traffic limits with the host before sharing a public URL. Local tests cover the application layer.

## Choosing a language

Set the default language during registration or change it in **Edit profile** or **Practice in** on the home page. JavaScript is the starting choice for new accounts without a preference. **Start practicing** opens the next unsolved exercise in the preferred language. The daily quest uses the same default.

The selector above each snippet switches languages without leaving the challenge. **Next challenge** continues in that language. **Make default** applies it to future practice. A written draft remains available when you switch back within the open exercise. The library and Community each have their own language selector. Shared discussion links include the selected language.

**My progress** shows completion out of 500 for each language. Select a language there to browse its exercises. Skill and mode totals use the preferred language. Completing a second version updates its language total. Overall progress and XP count each challenge once. Bookmarks are shared across languages. Existing completions are credited to the language the learner originally saw.

## Practice

- **Start practicing** opens the first unsolved challenge. The daily quest picks one challenge from the full library each local calendar day. It shares completion and XP with that challenge.
- Use **Challenges** to search, bookmark and filter by skill, mode, language, level and completion. The library shows 20 results per page. Your filters and page number are part of the link, so you can return to a particular view.
- Skills include numbers and operators, strings and parsing, arrays and slicing, conditions and logic, loops and state, objects and dictionaries, sets and duplicates, functions and scope, sorting and search, recursion and data pipelines. Select a skill in **My progress** to practice it.
- Multiple-choice answers receive immediate feedback. Written answers use a worked example and a self-review checklist. There is no AI grading or network submission.
- After an answer, step through the highlighted lines to see how the code reaches its result.
- Find your solved challenges, streak, and experience under **My progress**. Easy, medium, and hard challenges award 10, 20, and 30 XP respectively. Replaying counts toward the daily streak but earns no duplicate XP.
- Progress syncs to the account server. **Cookie settings** lets you clear older guest data from this browser. Written practice responses are temporary.

## Community and feedback

The Community page has one discussion topic per challenge. Search by title or filter by skill and mode. Participants add notes and share a snapshot using **Copy discussion link**. A new reply creates a new link. The text is in the URL fragment and anyone who gets it can change or forward it. On localhost, **Copy discussion** copies the question and notes. Code snippets and exercises are available after sign-in. There is no public feed, live synchronization or central database of posts.

The contact form supports product feedback, issues, privacy questions and deletion requests. The age choice stays in the page. The form is available to self-declared adults only. When the hosted inbox is unavailable, **Open email draft** opens the visitor's mail app after consent. The visitor reviews the draft and decides whether to send it. **Copy message** works without a configured mail app.

## Local review before launch

1. Start the server with `npm run dev`. Open [recursion in Python](http://127.0.0.1:5173/#challenges?skill=recursion&language=Python), verify the sign-in prompt, sign in, change the mode, then reset the filters and try the last page.
2. Complete one exercise in each mode. Step through the walkthrough with the keyboard and confirm that replaying awards no extra XP. Check the skill totals in **My progress**.
3. Create an account in C++, solve an exercise, then switch to Java in the same challenge. Check both language totals and that XP stays unchanged after the second solution. Edit the default and sign back in to confirm it persists. Sign out to return to the public cover. Use a disposable local account to test deletion.
4. Open a discussion from a solved challenge and try a note. Test **Open email draft** with sample text and close the draft without sending. Repeat on a narrow screen and check code readability, keyboard focus and dialog scrolling.

## Release notes

The public site uses local scripts, images and licensed fonts. It includes no analytics SDK, advertising, stock photography, payments, marketing email or mailing list. The optional feedback service uses [Netlify spam filtering](https://docs.netlify.com/manage/forms/spam-filters/). Review the host's actual logging, retention and form settings before release.

The policies describe the current free version. The contact page lists the student creator, email and Instagram handle. Review applicable local requirements and actual retention practices before relying on these draft policies. For the design review, see the [privacy notice guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-privacy-information-should-we-provide/), [children's privacy guidance](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions), [contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [keyboard guidance](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html). The automated tests cover selected colors and controls. A browser and assistive technology review is still needed.

## Work on the project

| Location | Purpose |
| --- | --- |
| [index.html](index.html) | Page structure, navigation and filters |
| [src/challenges.js](src/challenges.js) | The original 16 exercises and definitions of the four practice modes |
| [catalog/skills.mjs](catalog/skills.mjs) | Skill names, sample inputs and 121 paired Python and JavaScript lessons |
| [catalog/repairs.mjs](catalog/repairs.mjs) | The bug, correct repair and alternatives for each debugging lesson |
| [catalog/paired-repairs.mjs](catalog/paired-repairs.mjs) | JavaScript and Python repair alternatives |
| [catalog/native.mjs](catalog/native.mjs) and [catalog/compiled.mjs](catalog/compiled.mjs) | C, C++ and Java algorithms and full program generation |
| [catalog/originals.mjs](catalog/originals.mjs) | Language variants of the first 16 exercises |
| [catalog/stages.mjs](catalog/stages.mjs) | Calculations used to build prediction and tracing exercises |
| [tools/generate-catalog.mjs](tools/generate-catalog.mjs) | Creates and verifies [src/catalog.js](src/catalog.js) for the authenticated library |
| [src/core.js](src/core.js) | Scoring, practice order, streaks and search |
| [src/community.js](src/community.js) | Discussion prompts, notes and sharing |
| [tools/public-topics.mjs](tools/public-topics.mjs) | Generates the public discussion index without challenge code or answers |
| [src/app.js](src/app.js) | Public pages, protected routes and practice interface |
| [src/account.js](src/account.js) | Sign-in, registration, sync and deletion UI |
| [server/account.mjs](server/account.mjs) | Account API shared by local and Netlify servers |
| [server/verification.mjs](server/verification.mjs) and [server/mail.mjs](server/mail.mjs) | Signup and administrator verification codes and email delivery |
| [netlify/functions/account.mjs](netlify/functions/account.mjs) | Deployment adapter |
| [src/style.css](src/style.css) | Desktop and mobile styles |
| [public/](public/) | Brand mark, illustrations, fonts and license |
| [ARTWORK.md](ARTWORK.md) | Illustration credits and generation prompts |
| [tests/](tests/) | Library, access control, signup, session and progress checks |

Each of the 121 lessons produces four exercises in all six languages. The generated [src/variants.js](src/variants.js) stores differences from the base exercises. The original 16 retain their IDs. Keep lesson keys stable to preserve bookmarks and completed challenges. To change a lesson, edit the files in `catalog/`, then run `npm run catalog`. The generated file `src/catalog.js` is also used by the account server to recognize saved challenge IDs.

`npm run verify:catalog` runs the reviewed examples, tests each repair option on the inputs learners see, and checks that the generated file is current. Both catalog commands require Node.js 22.13 or newer, Python 3.10+ (`python3`), GCC (`gcc` and `g++` with C17 and C++17), and JDK 17+ (`java` and `javac`) on PATH. TypeScript snippets run after type stripping. Only run catalog commands on trusted source files. Playing, serving, building and deploying the site use the prebuilt catalog and require no language compilers.

Run `npm test` for the local tests. They simulate email delivery with an in-memory inbox and never send email. Run `npm run build` to copy the site to `decomplieme-web/dist`. Make changes in the root source files and rebuild the copy when needed. The old Vite configuration and dependency directory are unused.
