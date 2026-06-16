# CYSCOM Members Portal (Admin Hub)

Welcome to the **CYSCOM Members Portal**. This repository contains the internal administrative frontend used by CYSCOM executives to manage events, track finances, run physical QR checkpoints, and administer the organization's user base.

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Core Functionalities](#core-functionalities)
3. [Event Suite Mechanics](#event-suite-mechanics)
4. [Financial Operations](#financial-operations)
5. [Local Development Setup](#local-development-setup)

---

## Architecture Overview
The portal is built as a Single Page Application (SPA) using **React**, **Vite**, and **TailwindCSS**. It acts as the command center, interfacing exclusively with the `cyscom-opensrc-api` over REST. 

Routing is handled via React Router, with a central `DashboardShell` wrapping all protected views. The application dynamically toggles between distinct operational panels based on the selected module.

---

## Core Functionalities

### 1. Global Dashboard
A top-level overview of organizational health, showcasing total upcoming events, active registration counts, and aggregate financial metrics.

### 2. User & Directory Management
- **Global Users Registry**: Superadmins can add, edit, or archive internal executive accounts. Archiving/making a user "legacy" revokes their dashboard access instantly.
- **User Groups Registry**: Defines segmented groups of external participants (e.g., Core Committee, VIPs, Guests) for targeted event access and dynamic ticket pricing.

### 3. Hot-Swappable API Integrations
For seamless testing during live event deployments, the portal includes an API Gateway configuration tab. Admins can hot-swap the backend URL directly from `localStorage`, allowing immediate toggling between localhost and production servers without rebuilding.

---

## Event Suite Mechanics
The **Event Suite** is the largest module within the Members Portal, designed to handle end-to-end event lifecycles. It is fully modularized into isolated components:

- **Branding & Form Settings**: Admins can customize event banners, typography, and toggle visibility. They can explicitly build custom JSON schemas for dynamic registration forms (text, dropdown, file upload).
- **User Group Categories**: Specify which predefined user groups are allowed to register for an event, and optionally assign them distinct pricing tiers.
- **QR Code Dispatch & Logs**: Generate and email AES-256 encrypted ticket QR codes. Admins can view real-time logs of which attendees have successfully cleared a physical checkpoint.
- **Scanner Workstation**: Turns any device into a physical event checkpoint. Using `html5-qrcode`, this component scans participant devices, decrypts the payload via the API, and enforces validation rules (e.g., stopping duplicates or unauthorized entries).

---

## Financial Operations
The **Financials Dashboard** brings advanced ledger tracking to events:
- **Budget Cloning**: Create and clone theoretical operational budgets by manipulating `Est. Sponsorships`, `Est. Registrations`, and `Cost per Reg`. The system dynamically outputs Net Profit Margins and Platform Deductions.
- **Itemized Drafting**: Break down the operational budget into categorical line-item estimates (e.g., Food, Marketing).
- **Actual Ledger**: Log real inbound capital (Sponsorships) and outbound expenditures (Bills). Features Bulk Transfer capabilities to migrate mis-logged bills between draft budgets securely.
- **Global Expenses**: Pre-defined vendor costs available organization-wide.

---

## Local Development Setup

Follow these steps to run the Members Portal locally. Ensure the `cyscom-opensrc-api` is running simultaneously on `localhost:5000`.

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Variables
Create a `.env` file in the root directory:
```env
# The URL pointing to your local OpenSrc API
VITE_API_URL=http://localhost:5000
```

### 3. Run the Development Server
```bash
npm run dev
```

The admin portal will spin up, typically on `http://localhost:5173`. Open your browser and log in with an administrator account to begin operations.
