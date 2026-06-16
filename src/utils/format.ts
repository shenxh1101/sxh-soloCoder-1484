export function formatMoney(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return '0.00';
  }
  return amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatDate(date: string | Date, withTime: boolean = false): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) {
    return '';
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const base = `${year}-${month}-${day}`;
  if (!withTime) {
    return base;
  }
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${base} ${hours}:${minutes}`;
}

export function numberToChinese(num: number): string {
  if (isNaN(num) || num === null || num === undefined) {
    return '';
  }
  if (num === 0) {
    return '零元整';
  }

  const digits = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
  const units = ['', '拾', '佰', '仟'];
  const bigUnits = ['', '万', '亿', '兆'];

  const negative = num < 0;
  num = Math.abs(num);

  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);

  let result = '';

  if (integerPart > 0) {
    const intStr = integerPart.toString();
    const groups: string[] = [];
    for (let i = intStr.length; i > 0; i -= 4) {
      groups.unshift(intStr.slice(Math.max(0, i - 4), i));
    }

    for (let g = 0; g < groups.length; g++) {
      const group = groups[g];
      let groupStr = '';
      let zeroFlag = false;

      for (let i = 0; i < group.length; i++) {
        const digit = parseInt(group[i]);
        const unitIndex = group.length - 1 - i;

        if (digit === 0) {
          zeroFlag = true;
        } else {
          if (zeroFlag) {
            groupStr += '零';
            zeroFlag = false;
          }
          groupStr += digits[digit] + units[unitIndex];
        }
      }

      if (groupStr) {
        result += groupStr + bigUnits[groups.length - 1 - g];
      } else if (g < groups.length - 1 && result && !result.endsWith('零')) {
        result += '零';
      }
    }

    result += '元';
  }

  if (decimalPart === 0) {
    result += '整';
  } else {
    const jiao = Math.floor(decimalPart / 10);
    const fen = decimalPart % 10;

    if (jiao > 0) {
      result += digits[jiao] + '角';
    } else if (integerPart > 0) {
      result += '零';
    }

    if (fen > 0) {
      result += digits[fen] + '分';
    }
  }

  return negative ? '负' + result : result;
}

export function generateOrderNo(sequence?: number): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const seq = sequence !== undefined
    ? String(sequence).padStart(4, '0')
    : String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `WX${year}${month}${day}${seq}`;
}

export function generatePurchaseOrderNo(sequence?: number): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const seq = sequence !== undefined
    ? String(sequence).padStart(4, '0')
    : String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `CG${year}${month}${day}${seq}`;
}
