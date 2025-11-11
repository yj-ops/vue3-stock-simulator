import Vue from 'vue';
import Vuex from 'vuex';
import { getFavoriteStocks, getUserSettings } from '@/utils/storage';

Vue.use(Vuex);

export default new Vuex.Store({
  state: {
    marketData: {},        // 市场数据
    favoriteStocks: getFavoriteStocks(),    // 自选股列表
    currentStock: null,    // 当前查看的股票
    userInfo: null,        // 用户信息
    settings: getUserSettings()           // 用户设置
  },
  mutations: {
    // 更新市场数据
    UPDATE_MARKET_DATA(state, data) {
      state.marketData = data;
    },
    // 更新自选股列表
    UPDATE_FAVORITE_STOCKS(state, stocks) {
      state.favoriteStocks = stocks;
    },
    // 更新当前查看的股票
    UPDATE_CURRENT_STOCK(state, stock) {
      state.currentStock = stock;
    },
    // 更新用户信息
    UPDATE_USER_INFO(state, info) {
      state.userInfo = info;
    },
    // 更新用户设置
    UPDATE_SETTINGS(state, settings) {
      state.settings = settings;
    }
  },
  actions: {
    // 更新市场数据
    updateMarketData({ commit }, data) {
      commit('UPDATE_MARKET_DATA', data);
    },
    // 更新自选股列表
    updateFavoriteStocks({ commit }, stocks) {
      commit('UPDATE_FAVORITE_STOCKS', stocks);
    },
    // 更新当前查看的股票
    updateCurrentStock({ commit }, stock) {
      commit('UPDATE_CURRENT_STOCK', stock);
    },
    // 更新用户信息
    updateUserInfo({ commit }, info) {
      commit('UPDATE_USER_INFO', info);
    },
    // 更新用户设置
    updateSettings({ commit }, settings) {
      commit('UPDATE_SETTINGS', settings);
    }
  },
  getters: {
    // 获取市场数据
    marketData: state => state.marketData,
    // 获取自选股列表
    favoriteStocks: state => state.favoriteStocks,
    // 获取当前查看的股票
    currentStock: state => state.currentStock,
    // 获取用户信息
    userInfo: state => state.userInfo,
    // 获取用户设置
    settings: state => state.settings
  }
}); 