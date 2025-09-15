# Buyer Lead Intake App

A comprehensive Next.js application for managing buyer leads and property inquiries. Built with TypeScript, Drizzle ORM, and modern React patterns.

## Features

### Core Functionality
- **Lead Management**: Create, view, edit, and delete buyer leads
- **Advanced Filtering**: Filter by city, property type, status, timeline, and search
- **CSV Import/Export**: Bulk import leads and export filtered data
- **Real-time Search**: Debounced search across name, phone, email, and notes
- **Pagination**: Server-side pagination with URL-synced state
- **History Tracking**: Complete audit trail of all changes

### Data Model
- **Buyers**: Complete lead information with validation
- **Property Types**: Apartment, Villa, Plot, Office, Retail
- **Cities**: Chandigarh, Mohali, Zirakpur, Panchkula, Other
- **Status Tracking**: New → Qualified → Contacted → Visited → Negotiation → Converted/Dropped
- **Budget Management**: Min/Max budget with validation
- **Timeline**: 0-3m, 3-6m, >6m, Exploring

### Technical Features
- **Authentication**: Simple demo auth with NextAuth.js
- **Validation**: Client and server-side validation with Zod
- **Rate Limiting**: API rate limiting for create/update operations
- **Error Handling**: Comprehensive error boundaries and user feedback
- **Accessibility**: ARIA labels, keyboard navigation, screen reader support
- **Testing**: Unit tests for validation logic
- **Type Safety**: Full TypeScript coverage

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: NextAuth.js
- **Validation**: Zod
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI primitives
- **Forms**: React Hook Form
- **Testing**: Jest + Testing Library

## Setup Instructions

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- npm or yarn

### 1. Clone and Install
```bash
git clone <repository-url>
cd buyer-lead-intake
npm install
```

### 2. Environment Configuration
Create `.env.local` file:
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/buyer_leads"

# NextAuth
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Database Setup
```bash
# Generate migration files
npm run db:generate

# Run migrations (you'll need to set up your database first)
npm run db:migrate

# Optional: Open Drizzle Studio for database management
npm run db:studio
```

### 4. Development
```bash
npm run dev
```

Visit `http://localhost:3000` and sign in with any email for demo purposes.

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   │   └── buyers/        # Buyer CRUD operations
│   ├── auth/              # Authentication pages
│   ├── buyers/            # Buyer management pages
│   └── layout.tsx         # Root layout
├── components/            # React components
│   ├── ui/               # Reusable UI components
│   ├── buyers-list.tsx   # Main buyers table
│   ├── buyer-detail.tsx  # Individual buyer view/edit
│   └── new-buyer-form.tsx # Lead creation form
├── lib/                  # Utilities and configurations
│   ├── db/              # Database schema and connection
│   ├── actions/         # Server actions
│   ├── validations/     # Zod schemas
│   └── utils.ts         # Helper functions
└── __tests__/           # Test files
```

## API Endpoints

### Buyers
- `GET /api/buyers` - List buyers with filtering/pagination
- `POST /api/buyers` - Create new buyer
- `GET /api/buyers/[id]` - Get buyer details
- `PUT /api/buyers/[id]` - Update buyer
- `DELETE /api/buyers/[id]` - Delete buyer
- `GET /api/buyers/[id]/history` - Get buyer change history

### CSV Operations
- `POST /api/buyers/import` - Import buyers from CSV
- `GET /api/buyers/export` - Export buyers to CSV

## Validation & Safety

### Client-Side Validation
- Form validation with React Hook Form + Zod
- Real-time validation feedback
- Conditional field requirements (BHK for residential properties)

### Server-Side Validation
- All API endpoints validate input with Zod
- Ownership checks for edit/delete operations
- Concurrency protection with `updatedAt` timestamps

### Rate Limiting
- 5 create requests per minute per user/IP
- 429 status code with retry-after header
- In-memory store (use Redis in production)

## Data Validation Rules

### Required Fields
- `fullName`: 2-80 characters
- `phone`: 10-15 digits
- `city`: Enum selection
- `propertyType`: Enum selection
- `purpose`: Buy/Rent
- `timeline`: Time range selection
- `source`: Lead source

### Conditional Requirements
- `bhk`: Required for Apartment/Villa properties
- `budgetMax`: Must be ≥ `budgetMin` when both present

### Optional Fields
- `email`: Valid email format
- `notes`: Max 1000 characters
- `tags`: Array of strings
- `budgetMin`/`budgetMax`: Positive integers

## CSV Import/Export

### Import Format
```csv
fullName,email,phone,city,propertyType,bhk,purpose,budgetMin,budgetMax,timeline,source,notes,tags,status
John Doe,john@example.com,1234567890,Chandigarh,Apartment,2,Buy,1000000,2000000,3-6m,Website,Looking for 2BHK,urgent;premium,New
```

### Export Features
- Respects current filters and search
- Includes all buyer data
- Proper CSV escaping for special characters
- Downloadable file with timestamp

## Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

Current test coverage includes:
- Zod validation schemas
- Budget constraint validation
- Phone number format validation
- BHK requirement logic
- CSV parsing and validation

## Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Environment Variables for Production
```env
DATABASE_URL="postgresql://..."
NEXTAUTH_SECRET="strong-random-secret"
NEXTAUTH_URL="https://your-domain.com"
```

## Design Decisions

### SSR vs Client-Side
- **Buyers List**: SSR for SEO and initial load performance
- **Forms**: Client-side for better UX and validation
- **Search/Filter**: Client-side with debouncing for responsiveness

### Validation Strategy
- **Client**: Immediate feedback with React Hook Form
- **Server**: Zod schemas ensure data integrity
- **Database**: Drizzle ORM provides type safety

### Ownership & Permissions
- Users can read all buyers (for team collaboration)
- Users can only edit/delete their own buyers
- Admin role can be added for full access

### State Management
- URL-synced filters for bookmarkable searches
- React state for form data and UI state
- Server state via API calls with proper loading states

## What's Implemented vs Skipped

### ✅ Implemented
- Complete CRUD operations
- Advanced filtering and search
- CSV import/export with validation
- Real-time form validation
- Ownership-based permissions
- Rate limiting
- Error boundaries
- Basic accessibility
- Unit tests for validation
- Responsive design

### ⏭️ Skipped (Nice-to-haves)
- File upload for attachments
- Advanced full-text search
- Optimistic updates with rollback
- Tag autocomplete/typeahead
- Status quick-actions in table
- Admin role management
- Email notifications
- Advanced analytics/reporting

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details