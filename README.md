# LocalMarket Connect

Mobile-first marketplace for local producers and nearby buyers using scheduled group pickup points. The V1 feature boundary is defined by the supplied system plan: product discovery, buyer–seller messages, single-item harvest pre-orders, pickup selection, seller listing/order tools, and admin moderation/reporting.

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Supabase (PostgreSQL, Auth, Storage)
- **Maps:** OpenStreetMap + Leaflet (no map API key)
- **Deployment:** Vercel or Netlify for the frontend; Supabase for data/auth/storage
- **CI:** GitHub Actions runs a production build

## V1 constraints

No delivery/shipping, online payment processing, multi-item cart, ratings/reviews, refund automation, offline mode, or Helper Encoder capability is included. Cash on pickup, GCash, and Maya are recorded as payment preferences only; the app does not collect or verify payments.
