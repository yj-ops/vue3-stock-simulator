/**
 * 通用工具函数模块
 * 提供数据格式化、计算等常用功能
 */

// 格式化数字
export const formatNumber = (num) => {
  if (num === undefined || num === null) return '--';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

/**
 * 格式化价格显示
 * @param {number} price - 原始价格数值
 * @param {number} [digits=2] - 保留小数位数
 * @returns {string} 格式化后的价格字符串
 */
export const formatPrice = (price, digits = 2) => {
  if (typeof price !== 'number' || isNaN(price)) return '--'
  return price.toFixed(digits)
};

/**
 * 格式化涨跌幅显示
 * @param {number} change - 涨跌幅数值
 * @param {number} [digits=2] - 保留小数位数
 * @returns {string} 格式化后的涨跌幅字符串，包含+/-符号
 */
export const formatChange = (change, digits = 2) => {
  if (typeof change !== 'number' || isNaN(change)) return '--'
  return (change > 0 ? '+' : '') + change.toFixed(digits)
};

// 获取股票颜色
export const getStockColor = (change) => {
  if (!change) return '#333'
  return change > 0 ? '#f5222d' : change < 0 ? '#52c41a' : '#333'
};

// 格式化日期
export const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const day = d.getDate().toString().padStart(2, '0')
  return `${year}-${month}-${day}`
};

/**
 * 防抖函数
 * @param {Function} fn - 需要防抖的函数
 * @param {number} delay - 延迟时间（毫秒）
 * @returns {Function} 防抖处理后的函数
 */
export const debounce = (fn, delay) => {
  let timer = null;
  return function (...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      fn.apply(this, args);
    }, delay);
  };
};

/**
 * 节流函数
 * @param {Function} fn - 需要节流的函数
 * @param {number} interval - 间隔时间（毫秒）
 * @returns {Function} 节流处理后的函数
 */
export const throttle = (fn, interval) => {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= interval) {
      last = now;
      fn.apply(this, args);
    }
  };
};

/**
 * 格式化成交量显示
 * @param {number} volume - 原始成交量数值
 * @returns {string} 格式化后的成交量字符串，自动转换单位（万、亿）
 */
export const formatVolume = (volume) => {
  if (typeof volume !== 'number' || isNaN(volume)) return '--'
  if (volume >= 100000000) {
    return (volume / 100000000).toFixed(2) + '亿'
  }
  if (volume >= 10000) {
    return (volume / 10000).toFixed(2) + '万'
  }
  return volume.toString()
};

/**
 * 格式化时间戳
 * @param {number} timestamp - 时间戳（毫秒）
 * @param {string} [format='YYYY-MM-DD HH:mm:ss'] - 输出格式
 * @returns {string} 格式化后的时间字符串
 */
export const formatTimestamp = (timestamp, format = 'YYYY-MM-DD HH:mm:ss') => {
  if (!timestamp) return '--'
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds)
};

/**
 * 计算涨跌幅
 * @param {number} current - 当前价格
 * @param {number} previous - 前一个价格（如昨收价）
 * @param {number} [digits=2] - 保留小数位数
 * @returns {number} 涨跌幅百分比
 */
export const calculateChange = (current, previous, digits = 2) => {
  if (!current || !previous) return 0
  return Number(((current - previous) / previous * 100).toFixed(digits))
};

/**
 * 格式化金额显示（带千位分隔符）
 * @param {number} amount - 金额数值
 * @param {number} [digits=2] - 保留小数位数
 * @returns {string} 格式化后的金额字符串
 */
export const formatAmount = (amount, digits = 2) => {
  if (typeof amount !== 'number' || isNaN(amount)) return '--'
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })
};

/**
 * 生成随机颜色
 * @returns {string} 十六进制颜色值
 */
export const randomColor = () => {
  return '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0')
};

/**
 * 深拷贝对象
 * @param {Object} obj - 需要拷贝的对象
 * @returns {Object} 拷贝后的新对象
 */
export const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj
  const clone = Array.isArray(obj) ? [] : {}
  for (let key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      clone[key] = deepClone(obj[key])
    }
  }
  return clone
};

// 格式化时间
export const formatTime = (time) => {
  if (!time) return ''
  const date = new Date(time)
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  const seconds = date.getSeconds().toString().padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
} 