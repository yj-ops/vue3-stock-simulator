<template>
  <view class="container">
    <!-- 用户信息 -->
    <view class="user-info">
      <image class="user-avatar" :src="userInfo.avatar" mode="aspectFill"></image>
      <view class="user-details">
        <text class="user-name">{{ userInfo.nickname }}</text>
        <text class="user-id">{{ userInfo.username }}</text>
      </view>
    </view>
    
    <!-- 资产信息 -->
    <view class="asset-info" v-if="userInfo.isLogin">
      <view class="asset-item">
        <text class="asset-label">总资产(元)</text>
        <text class="asset-value">{{ userInfo.totalAssets }}</text>
      </view>
      <view class="asset-details">
        <view class="asset-detail-item">
          <text class="detail-label">可用资金</text>
          <text class="detail-value">{{ userInfo.availableFunds }}</text>
        </view>
        <view class="asset-detail-item">
          <text class="detail-label">持仓市值</text>
          <text class="detail-value">{{ userInfo.positionValue }}</text>
        </view>
      </view>
    </view>

    <!-- 功能列表 -->
    <view class="function-list">
      <view class="function-item" @click="handleSetting">
        <text class="icon">⚙️</text>
        <text class="title">系统设置</text>
        <text class="arrow">></text>
      </view>
      <view class="function-item" @click="handleAbout">
        <text class="icon">ℹ️</text>
        <text class="title">关于我们</text>
        <text class="arrow">></text>
      </view>
      <view class="function-item" @click="handleFeedback">
        <text class="icon">📝</text>
        <text class="title">意见反馈</text>
        <text class="arrow">></text>
      </view>
    </view>

    <view class="menu-list">
      <view class="menu-item" @click="navigateToPage('/pages/user/settings')">
        <image src="/static/images/shezhi.png" class="menu-icon"></image>
        <text class="menu-text">账户设置</text>
        <image src="/static/images/right.png" class="arrow-icon"></image>
      </view>
      <view class="menu-item" @click="navigateToPage('/pages/user/recharge')">
        <image src="/static/images/jiaoyi.png" class="menu-icon"></image>
        <text class="menu-text">账户充值</text>
        <image src="/static/images/right.png" class="arrow-icon"></image>
      </view>
      <view class="menu-item">
        <image src="/static/images/xiaoxi.png" class="menu-icon"></image>
        <text class="menu-text">消息通知</text>
        <image src="/static/images/right.png" class="arrow-icon"></image>
      </view>
      <view class="menu-item">
        <image src="/static/images/shoucang.png" class="menu-icon"></image>
        <text class="menu-text">我的收藏</text>
        <image src="/static/images/right.png" class="arrow-icon"></image>
      </view>
    </view>
  </view>
</template>

<script>
import { getStorage, STORAGE_KEYS } from '@/utils/storage';

export default {
  data() {
    return {
      userInfo: {
        isLogin: false,
        userId: '',
        username: '',
        nickname: '未登录',
        avatar: '/static/images/default-avatar.png',
        isVip: false,
        totalAssets: '0.00',
        availableFunds: '0.00',
        positionValue: '0.00',
        totalProfit: '0.00'
      }
    };
  },
  
  onLoad() {
    this.checkLogin();
  },
  methods: {
    // 处理登录
    handleLogin() {
      uni.navigateTo({
        url: '/pages/user/login'
      });
    },
    // 处理设置
    handleSetting() {
      uni.navigateTo({
        url: '/pages/user/setting'
      });
    },
    // 处理关于
    handleAbout() {
      uni.navigateTo({
        url: '/pages/user/about'
      });
    },
    // 处理反馈
    handleFeedback() {
      uni.navigateTo({
        url: '/pages/user/feedback'
      });
    },
    navigateToPage(url) {
      uni.navigateTo({
        url: url
      });
    },
    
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
          totalProfit: '0.00'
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
          totalProfit: '0.00'
        };
        
        return false;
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
          this.userInfo.availableFunds = assetData.availableFunds || '0.00';
          this.userInfo.totalAssets = assetData.totalAssets || '0.00';
          this.userInfo.totalProfit = assetData.totalProfit || '0.00';
          this.userInfo.positionValue = assetData.positionValue || '0.00';
          
          console.log('获取到的资产信息:', assetData);
        } else {
          console.error('获取用户资产信息失败:', res.result);
        }
      } catch (error) {
        console.error('获取用户资产信息失败:', error);
      }
    }
  }
};
</script>

<style lang="scss" scoped>
.container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.user-info {
  display: flex;
  align-items: center;
  padding: 40rpx;
  background-color: #fff;
  margin-bottom: 20rpx;

  .user-avatar {
    width: 120rpx;
    height: 120rpx;
    border-radius: 60rpx;
    margin-right: 30rpx;
  }

  .user-details {
    .user-name {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
      margin-bottom: 10rpx;
    }

    .user-id {
      font-size: 28rpx;
      color: #999;
    }
  }
}

.asset-info {
  background-color: #fff;
  padding: 30rpx;
  margin-bottom: 20rpx;

  .asset-item {
    margin-bottom: 20rpx;

    .asset-label {
      font-size: 28rpx;
      color: #333;
    }

    .asset-value {
      font-size: 28rpx;
      color: #333;
    }
  }

  .asset-details {
    .asset-detail-item {
      margin-bottom: 10rpx;

      .detail-label {
        font-size: 28rpx;
        color: #999;
      }

      .detail-value {
        font-size: 28rpx;
        color: #333;
      }
    }
  }
}

.function-list {
  background-color: #fff;

  .function-item {
    display: flex;
    align-items: center;
    padding: 30rpx;
    border-bottom: 1rpx solid #eee;

    .icon {
      margin-right: 20rpx;
      font-size: 36rpx;
    }

    .title {
      flex: 1;
      font-size: 28rpx;
      color: #333;
    }

    .arrow {
      font-size: 28rpx;
      color: #999;
    }
  }
}

.menu-list {
  background-color: #fff;
  margin-top: 20rpx;

  .menu-item {
    display: flex;
    align-items: center;
    padding: 30rpx;
    border-bottom: 1rpx solid #eee;

    .menu-icon {
      width: 40rpx;
      height: 40rpx;
      margin-right: 20rpx;
    }

    .menu-text {
      flex: 1;
      font-size: 28rpx;
      color: #333;
    }

    .arrow-icon {
      width: 20rpx;
      height: 20rpx;
    }
  }
}
</style> 