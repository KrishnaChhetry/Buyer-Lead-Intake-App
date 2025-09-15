import { createBuyerSchema, csvImportRowSchema } from '../validations/buyer';

describe('Buyer Validations', () => {
  describe('createBuyerSchema', () => {
    it('should validate a valid buyer with all required fields', () => {
      const validBuyer = {
        fullName: 'John Doe',
        email: 'john@example.com',
        phone: '1234567890',
        city: 'Chandigarh',
        propertyType: 'Apartment',
        bhk: '2',
        purpose: 'Buy',
        budgetMin: 1000000,
        budgetMax: 2000000,
        timeline: '3-6m',
        source: 'Website',
        notes: 'Looking for a 2BHK apartment',
        tags: ['urgent', 'premium'],
      };

      const result = createBuyerSchema.safeParse(validBuyer);
      expect(result.success).toBe(true);
    });

    it('should require BHK for Apartment property type', () => {
      const buyerWithoutBHK = {
        fullName: 'John Doe',
        phone: '1234567890',
        city: 'Chandigarh',
        propertyType: 'Apartment',
        purpose: 'Buy',
        timeline: '3-6m',
        source: 'Website',
      };

      const result = createBuyerSchema.safeParse(buyerWithoutBHK);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toContain('bhk');
      }
    });

    it('should not require BHK for non-residential property types', () => {
      const buyerForOffice = {
        fullName: 'John Doe',
        phone: '1234567890',
        city: 'Chandigarh',
        propertyType: 'Office',
        purpose: 'Buy',
        timeline: '3-6m',
        source: 'Website',
      };

      const result = createBuyerSchema.safeParse(buyerForOffice);
      expect(result.success).toBe(true);
    });

    it('should validate budget constraints', () => {
      const buyerWithInvalidBudget = {
        fullName: 'John Doe',
        phone: '1234567890',
        city: 'Chandigarh',
        propertyType: 'Apartment',
        bhk: '2',
        purpose: 'Buy',
        budgetMin: 2000000,
        budgetMax: 1000000, // Max less than min
        timeline: '3-6m',
        source: 'Website',
      };

      const result = createBuyerSchema.safeParse(buyerWithInvalidBudget);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toContain('budgetMax');
      }
    });

    it('should validate phone number format', () => {
      const buyerWithInvalidPhone = {
        fullName: 'John Doe',
        phone: '123', // Too short
        city: 'Chandigarh',
        propertyType: 'Apartment',
        bhk: '2',
        purpose: 'Buy',
        timeline: '3-6m',
        source: 'Website',
      };

      const result = createBuyerSchema.safeParse(buyerWithInvalidPhone);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toContain('phone');
      }
    });
  });

  describe('csvImportRowSchema', () => {
    it('should parse CSV row data correctly', () => {
      const csvRow = {
        fullName: 'Jane Smith',
        email: 'jane@example.com',
        phone: '9876543210',
        city: 'Mohali',
        propertyType: 'Villa',
        bhk: '3',
        purpose: 'Rent',
        budgetMin: '50000',
        budgetMax: '75000',
        timeline: '0-3m',
        source: 'Referral',
        notes: 'Looking for a villa',
        tags: 'luxury,pool',
        status: 'New',
      };

      const result = csvImportRowSchema.safeParse(csvRow);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.budgetMin).toBe(50000);
        expect(result.data.budgetMax).toBe(75000);
        expect(result.data.tags).toEqual(['luxury', 'pool']);
      }
    });
  });
});
