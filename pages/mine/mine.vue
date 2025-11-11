<template>
  <view class="mine-container">
    <!-- 用户信息卡片 -->
    <view class="user-card" @click="handleUserCardClick">
      <view class="user-info">
        <image class="avatar" :src="userInfo.avatar || '/static/images/default-avatar.png'" mode="aspectFill"></image>
        <view class="info-content">
          <text class="nickname">{{ userInfo.nickname || '未登录' }}</text>
          <text class="account">{{ userInfo.isLogin ? userInfo.username : '点击登录账号' }}</text>
        </view>
      </view>
      <view class="vip-info" v-if="userInfo.isVip">
        <image src="/static/images/vip.png" mode="aspectFit" class="vip-icon"></image>
        <text class="vip-text">VIP会员</text>
      </view>
    </view>

    <!-- 资产概览 -->
    <view class="asset-overview">
      <view class="asset-item">
        <text class="label">总资产(元)</text>
        <text class="value">{{ userInfo.totalAssets || '0.00' }}</text>
      </view>
      <view class="asset-item">
        <text class="label">持仓盈亏</text>
        <text class="value" :class="getProfitClass(userInfo.totalProfit)">
          {{ userInfo.totalProfit > 0 ? '+' : '' }}{{ userInfo.totalProfit || '0.00' }}
        </text>
      </view>
    </view>

    <!-- 功能菜单 -->
    <view class="function-list">
      <view class="function-group">
        <view class="group-title">交易管理</view>
        <view class="menu-grid">
          <view class="menu-item" v-for="(item, index) in tradeMenus" :key="index" @click="handleMenuClick(item)">
            <view class="menu-icon-wrap">
              <uni-icons :type="item.icon" size="24" color="#3a7bd5"></uni-icons>
            </view>
            <text class="menu-text">{{ item.name }}</text>
          </view>
        </view>
      </view>

      <view class="function-group">
        <view class="group-title">自选管理</view>
        <view class="menu-list">
          <view class="list-item" @click="navigateToFavorite">
            <view class="item-left">
              <uni-icons type="star" size="20" color="#3a7bd5" class="item-icon"></uni-icons>
              <text class="item-text">自选股管理</text>
            </view>
            <uni-icons type="right" size="16" color="#999" class="arrow-icon"></uni-icons>
          </view>
          <view class="list-item" @click="navigateToMarketSearch">
            <view class="item-left">
              <uni-icons type="search" size="20" color="#3a7bd5" class="item-icon"></uni-icons>
              <text class="item-text">添加自选股</text>
            </view>
            <uni-icons type="right" size="16" color="#999" class="arrow-icon"></uni-icons>
          </view>
        </view>
      </view>

      <view class="function-group">
        <view class="group-title">资金管理</view>
        <view class="menu-list">
          <view class="list-item" @click="navigateToRecharge">
            <view class="item-left">
              <uni-icons type="wallet" size="20" color="#3a7bd5" class="item-icon"></uni-icons>
              <text class="item-text">账户充值</text>
            </view>
            <uni-icons type="right" size="16" color="#999" class="arrow-icon"></uni-icons>
          </view>
        </view>
      </view>

      <view class="function-group">
        <view class="group-title">其他服务</view>
        <view class="menu-list">
          <view class="list-item" v-for="(item, index) in serviceMenus" :key="index" @click="handleMenuClick(item)">
            <view class="item-left">
              <uni-icons :type="item.icon" size="20" color="#3a7bd5" class="item-icon"></uni-icons>
              <text class="item-text">{{ item.name }}</text>
            </view>
            <uni-icons type="right" size="16" color="#999" class="arrow-icon"></uni-icons>
          </view>
        </view>
      </view>
    </view>

    <!-- 退出登录按钮 -->
    <view class="logout-button" v-if="userInfo.isLogin" @click="handleLogout">
      <text>退出登录</text>
    </view>
  </view>
</template>

<script>
import { getStorage, removeStorage, STORAGE_KEYS } from '@/utils/storage';
import uniIcons from '@/uni_modules/uni-icons/components/uni-icons/uni-icons.vue';

export default {
  components: {
    uniIcons
  },
  data() {
    return {
      userInfo: {
        isLogin: false,
        userId: '',
        username: '',
        nickname: '未登录',
        account: '点击登录账号',
        avatar: '/static/images/default-avatar.png',
        isVip: false,
        totalAssets: '0.00',
        totalProfit: '0.00',
        token: ''
      },
      tradeMenus: [
        { name: '交易记录', icon: 'list', path: '/pages/trade-record/trade-record' },
        { name: '委托管理', icon: 'settings', path: '/pages/order-manage/order-manage' },
        { name: '成交查询', icon: 'search', path: '/pages/trade-query/trade-query' },
        { name: '历史交割', icon: 'calendar', path: '/pages/history-delivery/history-delivery' }
      ],
      serviceMenus: [
        { name: '安全中心', icon: 'locked', path: '/pages/security/security' },
        { name: '消息中心', icon: 'notification', path: '/pages/message/message' },
        { name: '在线客服', icon: 'staff', path: '/pages/customer-service/customer-service' },
        { name: '设置', icon: 'gear', path: '/pages/settings/settings' }
      ]
    }
  },
  
  onShow() {
    // 每次显示页面时重新获取用户信息
    this.checkLogin();
    
    // 如果已登录，获取用户资产信息
    if (this.userInfo.isLogin) {
      this.getUserAssetInfo();
    }
  },
  
  methods: {
    /**
     * 检查登录状态
     */
    checkLogin() {
      const userData = getStorage(STORAGE_KEYS.TOKEN);
      
      if (userData) {
        // 设置基本用户信息
        this.userInfo = {
          isLogin: true,
          userId: userData.userId,
          username: userData.username,
          nickname: userData.nickname || userData.username,
          avatar: userData.avatar || '/static/images/default-avatar.png',
          isVip: false,
          totalAssets: '0.00',
          availableFunds: '0.00',
          positionValue: '0.00',
          totalProfit: '0.00',
          token: userData.token // 添加token
        };
        
        return true;
      } else {
        // 未登录
        this.userInfo = {
          isLogin: false,
          userId: '',
          username: '',
          nickname: '未登录',
          avatar: '/static/images/default-avatar.png',
          isVip: false,
          totalAssets: '0.00',
          availableFunds: '0.00',
          positionValue: '0.00',
          totalProfit: '0.00',
          token: ''
        };
        
        return false;
      }
    },
    
    /**
     * 获取用户资产信息
     */
    async getUserAssetInfo() {
      try {
        // 调用云函数获取用户资产信息
        const res = await uniCloud.callFunction({
          name: 'get-user-assets',
          data: { 
            userId: this.userInfo.userId,
            token: this.userInfo.token
          }
        });
        
        if (res.result && res.result.code === 0) {
          const assetData = res.result.data;
          
          // 打印完整的返回数据，便于调试
          console.log('完整的返回数据:', JSON.stringify(res.result));
          
          // 检查是否返回了多条记录，如果是，找到匹配当前用户ID的记录
          if (Array.isArray(assetData)) {
            console.log('返回了多条记录，尝试匹配用户ID');
            const userAsset = assetData.find(item => item.user_id === this.userInfo.userId);
            if (userAsset) {
              console.log('找到匹配的用户资产记录:', userAsset);
              // 使用找到的匹配记录
              this.updateUserAssetInfo(userAsset);
              return;
            }
          }
          
          // 如果不是数组或没找到匹配记录，使用返回的数据
          this.updateUserAssetInfo(assetData);
        } else {
          console.error('获取用户资产信息失败:', res.result);
        }
      } catch (error) {
        console.error('获取用户资产信息失败:', error);
      }
    },
    
    /**
     * 更新用户资产信息
     */
    updateUserAssetInfo(assetData) {
      // 更新用户资产信息
      this.userInfo.availableFunds = assetData.availableFunds || assetData.available_funds || '0.00';
      this.userInfo.totalAssets = assetData.totalAssets || assetData.total_assets || '0.00';
      this.userInfo.totalProfit = assetData.totalProfit || assetData.total_profit || '0.00';
      this.userInfo.positionValue = assetData.positionValue || assetData.position_value || '0.00';
      this.userInfo.isVip = assetData.isVip || assetData.is_vip || false;
      
      console.log('设置的资产信息:', {
        availableFunds: this.userInfo.availableFunds,
        totalAssets: this.userInfo.totalAssets,
        totalProfit: this.userInfo.totalProfit,
        positionValue: this.userInfo.positionValue
      });
    },
    
    /**
     * 获取盈亏显示样式
     */
    getProfitClass(profit) {
      if (!profit) return '';
      return parseFloat(profit) >= 0 ? 'profit-up' : 'profit-down';
    },
    
    /**
     * 处理菜单点击
     */
    handleMenuClick(item) {
      if (!this.userInfo.isLogin) {
        this.navigateToLogin();
        return;
      }
      
      uni.navigateTo({
        url: item.path
      });
    },
    
    /**
     * 处理用户卡片点击
     */
    handleUserCardClick() {
      if (!this.userInfo.isLogin) {
        this.navigateToLogin();
      }
    },
    
    /**
     * 跳转到登录页面
     */
    navigateToLogin() {
      uni.navigateTo({
        url: '/pages/user/login'
      });
    },
    
    /**
     * 跳转到自选股页面
     */
    navigateToFavorite() {
      if (!this.userInfo.isLogin) {
        this.navigateToLogin();
        return;
      }
      
      uni.navigateTo({
        url: '/pages/market/market'
      });
    },
    
    /**
     * 跳转到股票搜索页面
     */
    navigateToMarketSearch() {
      if (!this.userInfo.isLogin) {
        this.navigateToLogin();
        return;
      }
      
      uni.navigateTo({
        url: '/pages/market/search'
      });
    },
    
    /**
     * 跳转到充值页面
     */
    navigateToRecharge() {
      if (!this.userInfo.isLogin) {
        this.navigateToLogin();
        return;
      }
      
      // 使用绝对路径
      const url = '/pages/user/recharge';
      console.log('跳转到充值页面:', url);
      
      uni.navigateTo({
        url: url,
        fail: (err) => {
          console.error('跳转失败:', err);
          // 尝试使用reLaunch
          uni.reLaunch({
            url: url
          });
        }
      });
    },
    
    /**
     * 处理退出登录
     */
    handleLogout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            // 清除本地存储的用户信息
            removeStorage(STORAGE_KEYS.TOKEN);
            
            // 重置用户信息
            this.checkLogin();
            
            uni.showToast({
              title: '已退出登录',
              icon: 'success'
            });
          }
        }
      });
    }
  }
}
</script>

<style lang="scss" scoped>
.mine-container {
  min-height: 100vh;
  background: #f8f9fc;
  padding-bottom: 40rpx;
}

.user-card {
  background: linear-gradient(135deg, #3a7bd5, #00d2ff);
  padding: 40rpx 30rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 0 0 30rpx 30rpx;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.15);
  margin-bottom: 30rpx;

  .user-info {
    display: flex;
    align-items: center;

    .avatar {
      width: 120rpx;
      height: 120rpx;
      border-radius: 60rpx;
      margin-right: 30rpx;
      border: 4rpx solid rgba(255, 255, 255, 0.6);
      box-shadow: 0 4rpx 10rpx rgba(0, 0, 0, 0.2);
    }

    .info-content {
      .nickname {
        font-size: 36rpx;
        font-weight: bold;
        color: #fff;
        display: block;
        text-shadow: 0 1rpx 2rpx rgba(0, 0, 0, 0.2);
      }

      .account {
        font-size: 28rpx;
        color: rgba(255, 255, 255, 0.9);
        margin-top: 10rpx;
        display: block;
      }
    }
  }

  .vip-info {
    display: flex;
    align-items: center;
    background: rgba(255, 255, 255, 0.2);
    padding: 10rpx 24rpx;
    border-radius: 30rpx;
    backdrop-filter: blur(10rpx);
    box-shadow: 0 4rpx 10rpx rgba(0, 0, 0, 0.1);

    .vip-icon {
      width: 32rpx;
      height: 32rpx;
      margin-right: 10rpx;
    }

    .vip-text {
      font-size: 24rpx;
      color: #fff;
      font-weight: 500;
    }
  }
}

.asset-overview {
  background: #fff;
  margin: 0 20rpx 30rpx;
  padding: 40rpx 30rpx;
  display: flex;
  justify-content: space-around;
  border-radius: 20rpx;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.08);

  .asset-item {
    text-align: center;
    position: relative;
    
    &:first-child::after {
      content: '';
      position: absolute;
      right: -15rpx;
      top: 15%;
      height: 70%;
      width: 1rpx;
      background: #eee;
    }

    .label {
      font-size: 28rpx;
      color: #888;
      display: block;
      margin-bottom: 16rpx;
    }

    .value {
      font-size: 40rpx;
      font-weight: bold;
      color: #333;

      &.profit-up {
        color: #ff4d4f;
        background: linear-gradient(90deg, #ff4d4f, #ff7875);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        text-shadow: 0 2rpx 4rpx rgba(255, 77, 79, 0.1);
      }

      &.profit-down {
        color: #52c41a;
        background: linear-gradient(90deg, #52c41a, #73d13d);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        text-shadow: 0 2rpx 4rpx rgba(82, 196, 26, 0.1);
      }
    }
  }
}

.function-list {
  padding: 0 20rpx;
}

.function-group {
  background: #fff;
  margin-bottom: 30rpx;
  border-radius: 20rpx;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.08);
  overflow: hidden;

  .group-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
    padding: 30rpx;
    border-bottom: 1rpx solid #f0f0f0;
    background: #fafafa;
    position: relative;
    padding-left: 50rpx;
    
    &::before {
      content: '';
      position: absolute;
      left: 30rpx;
      top: 50%;
      transform: translateY(-50%);
      width: 6rpx;
      height: 28rpx;
      background: linear-gradient(to bottom, #3a7bd5, #00d2ff);
      border-radius: 3rpx;
    }
  }
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 30rpx;
  gap: 30rpx;

  .menu-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    transition: transform 0.2s;
    
    &:active {
      transform: scale(0.95);
    }

    .menu-icon-wrap {
      width: 80rpx;
      height: 80rpx;
      margin-bottom: 16rpx;
      padding: 16rpx;
      background: linear-gradient(135deg, #f5f7fa, #e9ecef);
      border-radius: 50%;
      box-shadow: 0 4rpx 10rpx rgba(0, 0, 0, 0.08);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .menu-text {
      font-size: 24rpx;
      color: #333;
    }
  }
}

.menu-list {
  .list-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 36rpx 30rpx;
    border-bottom: 1rpx solid #f0f0f0;
    transition: background-color 0.2s;
    
    &:active {
      background-color: #f9f9f9;
    }

    &:last-child {
      border-bottom: none;
    }

    .item-left {
      display: flex;
      align-items: center;

      .item-icon {
        margin-right: 20rpx;
      }

      .item-text {
        font-size: 28rpx;
        color: #333;
      }
    }

    .arrow-icon {
      width: 32rpx;
      height: 32rpx;
      opacity: 0.8;
    }
  }
}

.logout-button {
  margin: 60rpx 30rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  background: #fff;
  border-radius: 44rpx;
  font-size: 32rpx;
  color: #ff4d4f;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.08);
  transition: all 0.3s;
  
  &:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
    background: #fff5f5;
  }
}
</style> 