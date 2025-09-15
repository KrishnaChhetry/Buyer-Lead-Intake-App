'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { parseCsv, validateCsvRow, generateCsv, downloadCsv } from '@/lib/csv-utils';
import { type CsvImportRow } from '@/lib/validations/buyer';

interface CsvImportExportProps {
  onImport: (data: CsvImportRow[]) => Promise<void>;
  onExport: () => Promise<any[]>;
  isImporting?: boolean;
  isExporting?: boolean;
}

export function CsvImportExport({ onImport, onExport, isImporting = false, isExporting = false }: CsvImportExportProps) {
  const [showImport, setShowImport] = useState(false);
  const [importData, setImportData] = useState<{
    rows: string[][];
    headers: string[];
    validRows: CsvImportRow[];
    errors: { row: number; message: string }[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const csvText = e.target?.result as string;
      const rows = parseCsv(csvText);
      
      if (rows.length === 0) {
        alert('CSV file is empty');
        return;
      }

      const headers = rows[0];
      const dataRows = rows.slice(1);
      
      const validRows: CsvImportRow[] = [];
      const errors: { row: number; message: string }[] = [];
      
      dataRows.forEach((row, index) => {
        const validation = validateCsvRow(row, headers, index);
        if (validation.isValid && validation.data) {
          validRows.push(validation.data);
        } else {
          validation.errors.forEach(error => {
            errors.push({ row: index + 2, message: error }); // +2 because of header row and 0-based index
          });
        }
      });

      setImportData({
        rows: dataRows,
        headers,
        validRows,
        errors,
      });
    };
    
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!importData || importData.validRows.length === 0) return;
    
    try {
      await onImport(importData.validRows);
      setShowImport(false);
      setImportData(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Import failed:', error);
      alert('Import failed. Please try again.');
    }
  };

  const handleExport = async () => {
    try {
      const data = await onExport();
      const csvContent = generateCsv(data);
      const filename = `buyers-export-${new Date().toISOString().split('T')[0]}.csv`;
      downloadCsv(csvContent, filename);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    }
  };

  return (
    <div className="flex space-x-2">
      <Button
        variant="outline"
        onClick={() => setShowImport(true)}
        disabled={isImporting}
      >
        Import CSV
      </Button>
      <Button
        variant="outline"
        onClick={handleExport}
        disabled={isExporting}
      >
        {isExporting ? 'Exporting...' : 'Export CSV'}
      </Button>

      {/* Import Modal */}
      {showImport && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Import CSV</h3>
              
              {!importData ? (
                <div>
                  <p className="text-sm text-gray-600 mb-4">
                    Select a CSV file with the following headers:
                    <br />
                    <code className="text-xs bg-gray-100 p-1 rounded">
                      fullName,email,phone,city,propertyType,bhk,purpose,budgetMin,budgetMax,timeline,source,notes,tags,status
                    </code>
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleFileSelect}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                </div>
              ) : (
                <div>
                  <div className="mb-4">
                    <p className="text-sm text-gray-600">
                      Found {importData.rows.length} rows. {importData.validRows.length} valid, {importData.errors.length} errors.
                    </p>
                  </div>

                  {importData.errors.length > 0 && (
                    <div className="mb-4 max-h-40 overflow-y-auto">
                      <h4 className="text-sm font-medium text-red-600 mb-2">Errors:</h4>
                      <div className="text-xs text-red-600 space-y-1">
                        {importData.errors.map((error, index) => (
                          <div key={index}>
                            Row {error.row}: {error.message}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {importData.validRows.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-green-600 mb-2">
                        Valid rows ({importData.validRows.length}):
                      </h4>
                      <div className="text-xs text-gray-600 max-h-32 overflow-y-auto">
                        {importData.validRows.slice(0, 5).map((row, index) => (
                          <div key={index} className="py-1">
                            {row.fullName} - {row.phone} - {row.city}
                          </div>
                        ))}
                        {importData.validRows.length > 5 && (
                          <div className="text-gray-400">... and {importData.validRows.length - 5} more</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end space-x-2 mt-6">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowImport(false);
                    setImportData(null);
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                >
                  Cancel
                </Button>
                {importData && importData.validRows.length > 0 && (
                  <Button
                    onClick={handleImport}
                    disabled={isImporting}
                  >
                    {isImporting ? 'Importing...' : `Import ${importData.validRows.length} rows`}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
