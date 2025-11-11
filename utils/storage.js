/**
 * 本地存储工具模块
 * 提供统一的本地数据存取接口
 */

/**
 * 存储键名常量
 */
export const STORAGE_KEYS = {
  FAVORITE_STOCKS: 'favorite_stocks',    // 自选股列表
  USER_SETTINGS: 'user_settings',        // 用户设置
  TRADE_RECORDS: 'trade_records',        // 交易记录
  TOKEN: 'user_token_info',              // 用户登录信息
  RECENT_STOCKS: 'recent_stocks',         // 最近查看的股票
  SETTINGS: 'app_settings',               // 应用设置
  SEARCH_HISTORY: 'search_history',         // 搜索历史
}

/**
 * 设置本地存储数据
 * @param {string} key - 存储键名
 * @param {any} value - 存储的数据
 */
export const setStorage = (key, value) => {
  try {
    uni.setStorageSync(key, value)
    return true
  } catch (error) {
    console.error('存储数据失败:', error)
    return false
  }
}

/**
 * 获取本地存储数据
 * @param {string} key - 存储键名
 * @param {any} defaultValue - 默认值，当数据不存在时返回
 * @returns {any} 存储的数据或默认值
 */
export const getStorage = (key, defaultValue = null) => {
  try {
    const value = uni.getStorageSync(key)
    return value || defaultValue
  } catch (error) {
    console.error('获取存储数据失败:', error)
    return defaultValue
  }
}

/**
 * 移除本地存储数据
 * @param {string} key - 存储键名
 */
export const removeStorage = (key) => {
  try {
    uni.removeStorageSync(key)
    return true
  } catch (error) {
    console.error('移除存储数据失败:', error)
    return false
  }
}

/**
 * 清空所有本地存储数据
 */
export const clearStorage = () => {
  try {
    uni.clearStorageSync()
    return true
  } catch (error) {
    console.error('清空存储失败:', error)
    return false
  }
}

/**
 * 存储自选股列表
 * @param {Array} stocks - 自选股数组
 */
export const setFavoriteStocks = (stocks) => {
  setStorage(STORAGE_KEYS.FAVORITE_STOCKS, stocks)
}

/**
 * 获取自选股列表
 * @returns {Array} 自选股数组
 */
export const getFavoriteStocks = () => {
  return getStorage(STORAGE_KEYS.FAVORITE_STOCKS, [])
}

/**
 * 添加自选股
 * @param {Object} stock - 股票信息对象
 * @returns {boolean} 是否添加成功
 */
export const addFavoriteStock = (stock) => {
  try {
    const stocks = getFavoriteStocks()
    // 检查是否已存在
    if (stocks.some(item => item.code === stock.code)) {
      return false
    }
    stocks.push(stock)
    setFavoriteStocks(stocks)
    return true
  } catch (error) {
    console.error('添加自选股失败:', error)
    return false
  }
}

/**
 * 移除自选股
 * @param {string} code - 股票代码
 * @returns {boolean} 是否移除成功
 */
export const removeFavoriteStock = (code) => {
  try {
    const stocks = getFavoriteStocks()
    const newStocks = stocks.filter(item => item.code !== code)
    setFavoriteStocks(newStocks)
    return true
  } catch (error) {
    console.error('移除自选股失败:', error)
    return false
  }
}

/**
 * 存储用户设置
 * @param {Object} settings - 设置对象
 */
export const setUserSettings = (settings) => {
  setStorage(STORAGE_KEYS.USER_SETTINGS, settings)
}

/**
 * 获取用户设置
 * @returns {Object} 设置对象
 */
export const getUserSettings = () => {
  return getStorage(STORAGE_KEYS.USER_SETTINGS, {})
}

/**
 * 添加交易记录
 * @param {Object} record - 交易记录对象
 */
export const addTradeRecord = (record) => {
  try {
    const records = getStorage(STORAGE_KEYS.TRADE_RECORDS, [])
    records.unshift({
      ...record,
      timestamp: Date.now()
    })
    setStorage(STORAGE_KEYS.TRADE_RECORDS, records)
  } catch (error) {
    console.error('添加交易记录失败:', error)
  }
}

/**
 * 获取交易记录
 * @param {number} [limit] - 获取记录的数量限制
 * @returns {Array} 交易记录数组
 */
export const getTradeRecords = (limit) => {
  const records = getStorage(STORAGE_KEYS.TRADE_RECORDS, [])
  return limit ? records.slice(0, limit) : records
}

/**
 * 添加最近查看的股票
 * @param {Object} stock - 股票信息对象
 */
export const addRecentStock = (stock) => {
  try {
    const stocks = getStorage(STORAGE_KEYS.RECENT_STOCKS, [])
    // 移除已存在的相同股票
    const newStocks = stocks.filter(item => item.code !== stock.code)
    // 添加到开头
    newStocks.unshift(stock)
    // 限制最大数量为10个
    if (newStocks.length > 10) {
      newStocks.pop()
    }
    setStorage(STORAGE_KEYS.RECENT_STOCKS, newStocks)
  } catch (error) {
    console.error('添加最近查看股票失败:', error)
  }
}

/**
 * 获取最近查看的股票
 * @returns {Array} 最近查看的股票数组
 */
export const getRecentStocks = () => {
  return getStorage(STORAGE_KEYS.RECENT_STOCKS, [])
}

/**
 * 保存用户登录信息
 * @param {Object} userInfo - 用户信息对象
 */
export const saveUserInfo = (userInfo) => {
  return setStorage(STORAGE_KEYS.TOKEN, userInfo)
}

/**
 * 获取用户登录信息
 * @returns {Object|null} 用户信息对象，如果不存在则返回null
 */
export const getUserInfo = () => {
  return getStorage(STORAGE_KEYS.TOKEN)
}

/**
 * 清除用户登录信息
 */
export const clearUserInfo = () => {
  return removeStorage(STORAGE_KEYS.TOKEN)
}

/**
 * 检查用户是否已登录
 * @returns {boolean} 是否已登录
 */
export const isUserLoggedIn = () => {
  const userInfo = getUserInfo()
  if (!userInfo || !userInfo.token) return false
  
  // 检查token是否过期
  if (userInfo.tokenExpired && userInfo.tokenExpired < Date.now()) {
    clearUserInfo() // 清除过期的登录信息
    return false
  }
  
  return true
} 