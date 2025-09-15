import { csvImportRowSchema, type CsvImportRow } from '@/lib/validations/buyer';

export function parseCsv(csvText: string): string[][] {
  const lines = csvText.split('\n').filter(line => line.trim());
  return lines.map(line => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  });
}

export function validateCsvRow(row: string[], headers: string[], rowIndex: number): {
  isValid: boolean;
  data?: CsvImportRow;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (row.length !== headers.length) {
    errors.push(`Row ${rowIndex + 1}: Expected ${headers.length} columns, got ${row.length}`);
    return { isValid: false, errors };
  }

  const rowData: Record<string, string> = {};
  headers.forEach((header, index) => {
    rowData[header] = row[index] || '';
  });

  try {
    const data = csvImportRowSchema.parse(rowData);
    return { isValid: true, data, errors: [] };
  } catch (error) {
    if (error instanceof Error) {
      errors.push(`Row ${rowIndex + 1}: ${error.message}`);
    }
    return { isValid: false, errors };
  }
}

export function generateCsv(data: any[]): string {
  if (data.length === 0) return '';
  
  const headers = [
    'fullName',
    'email',
    'phone',
    'city',
    'propertyType',
    'bhk',
    'purpose',
    'budgetMin',
    'budgetMax',
    'timeline',
    'source',
    'notes',
    'tags',
    'status'
  ];
  
  const csvRows = [headers.join(',')];
  
  data.forEach(row => {
    const csvRow = headers.map(header => {
      let value = row[header] || '';
      
      // Handle arrays (like tags)
      if (Array.isArray(value)) {
        value = value.join(',');
      }
      
      // Escape quotes and wrap in quotes if contains comma
      if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
        value = `"${value.replace(/"/g, '""')}"`;
      }
      
      return value;
    });
    
    csvRows.push(csvRow.join(','));
  });
  
  return csvRows.join('\n');
}

export function downloadCsv(csvContent: string, filename: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
