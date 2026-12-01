export const maxCsvBytes = 256 * 1024;

export function patentImportFileError(file:Pick<File,'name'|'size'>):string|null {
 if (!/\.(csv|xlsx)$/i.test(file.name)) return 'CSV 또는 XLSX 파일을 선택해 주세요.';
 if (file.size===0 || file.size>maxCsvBytes) return '파일은 비어 있지 않아야 하며 256KB 이하여야 합니다.';
 return null;
}
