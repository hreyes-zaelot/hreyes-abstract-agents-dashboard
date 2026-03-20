---
id: au-01-login
sort: 18
figma:
  - name: Login Screen
    url: https://www.figma.com/design/gYDThisbvPo4cR3edui6p4/Dashboard?node-id=15-2&t=YQl1GsiDnzIDSBrq-4
---

# Spec: Login Screen & User Creation

## Purpose

Allow users to authenticate into the system using email and password, and allow new users
to be created directly from within the application. All user data must be persisted in the
database — no mock or in-memory stores.

---

## Unauthenticated Access

WHEN a user visits any route in the application without being logged in

→ the system redirects the user to `/login`

The `/login` route is the only publicly accessible route. All other routes require a valid
session token.

---

## Layout Constraints

The login page must NOT render the application sidebar or any navigation shell.

The login page uses its own standalone layout — a full-screen two-column split:

- **Left column**: brand/visual panel with yellow background
- **Right column**: authentication form on a white background

This layout applies to desktop (`lg` and above). On mobile, the visual panel is hidden and
the form takes full width.

---

## Screen: Login Screen

### Main Layout

AT the login screen
I SEE the screen divided into two columns

AT the LEFT column
I SEE the brand visual panel with a yellow background

AT the RIGHT column
I SEE the authentication form on a white background

---

### Brand Panel (Left Column)

AT the left column
I SEE the SpecRun logo mark in the top-left corner
I SEE the product name "SpecRun" next to the logo

AT the center area of the left column
I SEE the headline:

> **QA testing, streamlined.**

AT below the headline
I SEE the description:

> Manage specs, run tests and track results — all in one place.

AT below the description
I SEE a list of features with checkmark icons:

- ✓ Spec management & versioning
- ✓ Automated run tracking
- ✓ Team notifications

AT the bottom-left of the left column
I SEE a summary card showing recent run statistics:

> **3 runs completed today**
> 12 specs passed · 0 failed

---

### Authentication Form (Right Column)

AT the top of the authentication form
I SEE the heading:

> **Welcome back**

AT below the heading
I SEE the subtitle:

> Sign in to your account

The form elements appear in the following vertical order:

1. Email address field
2. Password field (with "Forgot password?" inline)
3. Sign In button
4. Divider ("or")
5. SSO button *(out of scope — see note below)*
6. "Don't have an account?" notice

---

### Input Field Styling

Input fields across the application — including this form — must use the **light input style**:

- Background: white (`--color-neutral-0` or `#ffffff`)
- Border: `--color-neutral-200` (light gray), 1px
- Text color: `--color-neutral-900`
- Label color: `--color-neutral-700`
- Placeholder color: `--color-neutral-400`
- On focus: border color changes to `--color-primary-400`

---

### Email Address Field

AT the form
I SEE an input field labeled **Email address**

The placeholder text is: `alex@acme.com`

WHEN the user enters text in the email field

→ the system validates that the email format is correct

Email validation must verify that:

- the email contains an `@`
- the email includes a valid domain suffix (e.g. `.com`, `.io`, `.org`)

---

### Password Field

AT below the email field
I SEE an input field labeled **Password**

AT the same row as the **Password** label, aligned to the right
I SEE a link labeled **Forgot password?**

WHEN I click Forgot password?

→ I am redirected to the Forgot Password Flow

*This flow will be defined in a separate spec.*

#### Password Visibility Toggle

AT the password input field, on the right side inside the input
I SEE a visibility toggle icon (eye icon)

WHEN the password is hidden

→ the password characters appear masked

WHEN I click the visibility icon

→ the password characters become visible

WHEN I click the icon again

→ the password becomes masked again

---

### Sign In Button

AT below the password field
I SEE a button labeled **Sign In**

The Sign In button is **disabled by default**.

#### Sign In Button Activation

WHEN the Email field and Password field are both filled
AND the email format is valid

→ the Sign In button becomes enabled

#### Login Validation

WHEN the user clicks the Sign In button

→ the button enters a loading state
→ the Sign In button, Email field, and Password field become disabled

WHEN the authentication process finishes

→ the loading state is removed

#### Successful Authentication

WHEN the email and password are valid and the user exists in the database

→ the system stores the access token in the client session
→ the user is redirected to `/specs`

The access token must be included as a Bearer token in the `Authorization` header
of all subsequent API requests made by the application.

#### Invalid Credentials

WHEN the user enters an email that does not exist in the database
OR the password does not match

→ an error message appears:

> "Invalid email or password. If you forgot your password please use the forgot password process."

---

### Divider

AT below the Sign In button
I SEE a horizontal divider with the label "or"

---

### SSO Button

> **Out of scope.** The "Continue with SSO" button is visible in the Figma design but is not
> implemented in this iteration. It should be rendered as a visible but disabled/non-functional
> placeholder so the layout matches the design.

---

### Contact Admin Notice

AT the bottom of the authentication form
I SEE the text:

> Don't have an account? **Contact your admin**

"Contact your admin" is not a link in this iteration.

---

## Database-Backed Authentication

Authentication must use a real persistent database. There must be no mock or in-memory user
stores in the authentication service.

### User Storage

The database must store users with at minimum:

- `id` — unique identifier (UUID)
- `email` — unique, used as the login identifier
- `name` — display name
- `password_hash` — bcrypt hash of the user's password (never store plaintext)
- `created_at` — timestamp

### Password Handling

- Passwords must be hashed using bcrypt before storage
- Login must compare the provided password against the stored hash using a constant-time comparison
- Plaintext passwords must never be logged or stored

### Token Issuance

WHEN login succeeds

→ the server issues a signed JWT access token
→ the token subject (`sub` claim) is the string `user_id` — passed as `identity=str(user.id)` to `create_access_token`
→ `email` and any other user context go in `additional_claims`, NOT in the identity
→ `issued_at` and `expires_at` are standard JWT claims set automatically by flask-jwt-extended
→ the token is returned to the client and stored in the session
→ all subsequent API requests must include the token as `Authorization: Bearer <token>`

---

## Create User

A **"Create user"** link is displayed at the bottom of the application navigation sidebar,
below the existing navigation items and above the user avatar.

*The navigation sidebar update is reflected in `nav-01-sidebar.spec`.*

### Create User Screen

WHEN I click the "Create user" link in the navigation

→ I am navigated to `/create-user`

The Create User screen uses the same standalone layout as the login page:
no sidebar, full-screen two-column split with brand panel on the left.

### Create User Form

AT the Create User screen
I SEE a heading: **Create account**
I SEE a subtitle: **Set up your SpecRun account**

The form fields appear in the following vertical order:

1. Name field
2. Email address field
3. Password field (with visibility toggle)
4. Create Account button

#### Name Field

- Label: **Name**
- Placeholder: `Jane Smith`
- Required, minimum 2 characters

#### Email Address Field

- Label: **Email address**
- Placeholder: `jane@acme.com`
- Required, same format validation as the login form
- If the email already exists in the database:

→ an inline error appears: "An account with this email already exists."

#### Password Field

- Label: **Password**
- Required, minimum 8 characters
- Includes visibility toggle (same behavior as login form)

#### Create Account Button

- Disabled by default
- Enabled when Name, Email, and Password fields are all filled and valid

WHEN the user clicks Create Account

→ the button enters a loading state
→ the system creates the user record in the database with a hashed password
→ the system automatically logs in as the newly created user (issues a JWT token)
→ the user is redirected to `/specs`

WHEN account creation fails (e.g. email already taken, server error)

→ an error message is displayed below the form
→ the form remains editable

---

## Acceptance Criteria

### AC1 — Login with real database credentials

GIVEN a user exists in the database
WHEN the user enters valid email and password on the login screen
THEN the user is authenticated
AND the user is redirected to `/specs`
AND an access token is stored in the client session

### AC2 — Token sent in API calls

GIVEN the user is logged in
WHEN the application makes any API request (e.g. fetching specs)
THEN the request includes an `Authorization: Bearer <token>` header
AND the server accepts the request and returns data (not 401)

### AC3 — Specs accessible after login

GIVEN the user is logged in with a valid token
WHEN the user navigates to `/specs`
THEN the specs list is loaded from the API
AND no redirect to `/login` occurs

### AC4 — Unauthenticated access is blocked

GIVEN the user is not logged in (no token in session)
WHEN the user navigates to any protected route (e.g. `/specs`)
THEN the user is redirected to `/login`

### AC5 — Create user and auto-login

GIVEN the user fills in valid name, email, and password on the Create User screen
WHEN the user clicks Create Account
THEN a new user record is created in the database
AND the user is automatically logged in
AND the user is redirected to `/specs`

### AC6 — Duplicate email is rejected

GIVEN an account with email `foo@example.com` already exists in the database
WHEN a user tries to create a new account with the same email
THEN an inline error is shown
AND no duplicate record is created in the database
