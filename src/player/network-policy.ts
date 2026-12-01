export function shouldBlockForWifi(wifiOnly: boolean, type: string | undefined): boolean {
  return wifiOnly && (type === 'CELLULAR' || type === 'NONE');
}
