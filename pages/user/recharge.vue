<template>
  <view class="recharge-container">
    <view class="header">
      <view class="title">账户充值</view>
      <view class="balance">
        <text class="label">当前可用资金</text>
        <text class="amount">{{ availableFunds }}元</text>
      </view>
    </view>
    
    <view class="recharge-form">
      <view class="input-section">
        <text class="label">充值金额</text>
        <view class="input-wrap">
          <text class="currency">¥</text>
          <input 
            type="digit" 
            v-model="amount" 
            class="amount-input"
            placeholder="请输入充值金额"
          />
        </view>
      </view>
      
      <view class="quick-amounts">
        <view 
          v-for="(item, index) in quickAmounts" 
          :key="index"
          :class="['amount-item', { active: amount === item.value }]"
          @click="selectAmount(item.value)"
        >
          {{ item.label }}
        </view>
      </view>
      
      <view class="payment-methods">
        <view class="section-title">支付方式</view>
        <view 
          v-for="(method, index) in paymentMethods" 
          :key="index"
          class="payment-method"
          @click="selectPaymentMethod(method.id)"
        >
          <image :src="method.icon" class="method-icon" />
          <text class="method-name">{{ method.name }}</text>
          <view class="radio-button" :class="{ active: selectedMethod === method.id }"></view>
        </view>
      </view>
      
      <button class="recharge-button" @click="handleRecharge">立即充值</button>
    </view>
    
    <view class="notice">
      <view class="notice-title">充值说明</view>
      <view class="notice-item">1. 本应用为模拟交易，充值金额不会产生实际支付</view>
      <view class="notice-item">2. 充值后资金将立即到账</view>
      <view class="notice-item">3. 如有问题请联系客服</view>
    </view>
  </view>
</template>

<script>
import { getStorage, STORAGE_KEYS } from '@/utils/storage'

export default {
  data() {
    return {
      availableFunds: '0.00',
      amount: '',
      selectedMethod: 'alipay',
      quickAmounts: [
        { label: '¥100', value: '100' },
        { label: '¥500', value: '500' },
        { label: '¥1000', value: '1000' },
        { label: '¥5000', value: '5000' },
        { label: '¥10000', value: '10000' },
        { label: '¥50000', value: '50000' }
      ],
      paymentMethods: [
        { id: 'alipay', name: '支付宝', icon: '@/static/images/alipay.png' },
        { id: 'wechat', name: '微信支付', icon: '@/static/images/wechat.png' },
        { id: 'bank', name: '银行卡', icon: '@/static/images/bank.png' }
      ],
      userData: null
    }
  },
  
  onLoad() {
    console.log('充值页面已加载');
    // 获取用户信息
    this.userData = getStorage(STORAGE_KEYS.TOKEN)
    if (!this.userData) {
      uni.showToast({
        title: '请先登录',
        icon: 'none'
      })
      uni.navigateTo({
        url: '/pages/user/login'
      })
      return
    }
    
    // 获取用户资产信息
    this.getUserAssetInfo()
  },
  
  // 页面显示时触发
  onShow() {
    console.log('充值页面显示');
    // 检查用户是否变更
    const currentUser = getStorage(STORAGE_KEYS.TOKEN)
    
    // 如果用户已登录且用户ID发生变化，重新加载数据
    if (this.userData && currentUser && this.userData.userId !== currentUser.userId) {
      console.log('用户已切换，重新加载数据')
      this.userData = currentUser
      
      // 重新获取资产数据
      this.getUserAssetInfo()
    }
  },
  
  methods: {
    /**
     * 获取用户资产信息
     */
    async getUserAssetInfo() {
      try {
        // 调用云函数获取用户资产信息
        const res = await uniCloud.callFunction({
          name: 'get-user-assets',
          data: { 
            userId: this.userData.userId,
            token: this.userData.token
          }
        })
        
        if (res.result && res.result.code === 0) {
          const assetData = res.result.data
          this.availableFunds = assetData.availableFunds || '0.00'
        } else {
          console.error('获取用户资产信息失败:', res.result)
          this.availableFunds = '0.00'
        }
      } catch (error) {
        console.error('获取用户资产信息失败:', error)
        this.availableFunds = '0.00'
      }
    },
    
    /**
     * 选择快速充值金额
     */
    selectAmount(value) {
      this.amount = value
    },
    
    /**
     * 选择支付方式
     */
    selectPaymentMethod(methodId) {
      this.selectedMethod = methodId
    },
    
    /**
     * 处理充值
     */
    async handleRecharge() {
      if (!this.amount || parseFloat(this.amount) <= 0) {
        uni.showToast({
          title: '请输入有效的充值金额',
          icon: 'none'
        })
        return
      }
      
      try {
        // 调用云函数执行充值
        const res = await uniCloud.callFunction({
          name: 'user-settings',
          data: {
            action: 'recharge',
            userId: this.userData.userId,
            token: this.userData.token,
            data: {
              amount: this.amount
            }
          }
        })
        
        if (res.result && res.result.code === 0) {
          uni.showToast({
            title: '充值成功',
            icon: 'success'
          })
          
          // 更新可用资金显示
          this.availableFunds = res.result.data.available_funds
          
          // 清空输入
          this.amount = ''
          
          // 延迟返回
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        } else {
          uni.showToast({
            title: res.result?.msg || '充值失败',
            icon: 'none'
          })
        }
      } catch (error) {
        console.error('充值失败:', error)
        uni.showToast({
          title: '充值失败，请重试',
          icon: 'none'
        })
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.recharge-container {
  min-height: 100vh;
  background-color: #f8f9fc;
  padding: 30rpx;
}

.header {
  background: linear-gradient(135deg, #3a7bd5, #00d2ff);
  border-radius: 20rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
  color: #fff;
  
  .title {
    font-size: 32rpx;
    font-weight: bold;
    color: rgba(255, 255, 255, 0.9);
    margin-bottom: 20rpx;
  }
  
  .balance {
    .label {
      font-size: 28rpx;
      color: rgba(255, 255, 255, 0.8);
      margin-bottom: 16rpx;
      display: block;
    }
    
    .amount {
      font-size: 52rpx;
      font-weight: bold;
      color: #fff;
      text-shadow: 0 1rpx 2rpx rgba(0, 0, 0, 0.1);
    }
  }
}

.recharge-form {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
  
  .input-section {
    margin-bottom: 40rpx;
    
    .label {
      font-size: 28rpx;
      color: #888;
      margin-bottom: 20rpx;
      display: block;
    }
    
    .input-wrap {
      display: flex;
      align-items: center;
      border-bottom: 1px solid #f0f0f0;
      padding-bottom: 20rpx;
      
      .currency {
        font-size: 44rpx;
        font-weight: bold;
        color: #333;
        margin-right: 20rpx;
      }
      
      .amount-input {
        flex: 1;
        font-size: 44rpx;
        height: 70rpx;
      }
    }
  }
  
  .quick-amounts {
    display: flex;
    flex-wrap: wrap;
    margin-bottom: 50rpx;
    
    .amount-item {
      width: 30%;
      height: 90rpx;
      line-height: 90rpx;
      text-align: center;
      background-color: #f5f7fa;
      border-radius: 16rpx;
      margin-right: 5%;
      margin-bottom: 20rpx;
      font-size: 30rpx;
      color: #333;
      transition: all 0.3s;
      
      &:nth-child(3n) {
        margin-right: 0;
      }
      
      &:active {
        transform: scale(0.95);
      }
      
      &.active {
        background: rgba(58, 123, 213, 0.1);
        color: #3a7bd5;
        border: 1px solid #3a7bd5;
        font-weight: 500;
      }
    }
  }
  
  .payment-methods {
    margin-bottom: 50rpx;
    
    .section-title {
      font-size: 28rpx;
      color: #888;
      margin-bottom: 20rpx;
    }
    
    .payment-method {
      display: flex;
      align-items: center;
      padding: 30rpx 0;
      border-bottom: 1px solid #f0f0f0;
      transition: background-color 0.2s;
      
      &:active {
        background-color: #f9f9f9;
      }
      
      &:last-child {
        border-bottom: none;
      }
      
      .method-icon {
        width: 70rpx;
        height: 70rpx;
        margin-right: 24rpx;
      }
      
      .method-name {
        flex: 1;
        font-size: 30rpx;
        color: #333;
        font-weight: 500;
      }
      
      .radio-button {
        width: 44rpx;
        height: 44rpx;
        border-radius: 50%;
        border: 2px solid #ddd;
        position: relative;
        transition: all 0.3s;
        
        &.active {
          border-color: #3a7bd5;
          
          &::after {
            content: '';
            position: absolute;
            width: 26rpx;
            height: 26rpx;
            background-color: #3a7bd5;
            border-radius: 50%;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
          }
        }
      }
    }
  }
  
  .recharge-button {
    width: 100%;
    height: 100rpx;
    line-height: 100rpx;
    background: linear-gradient(90deg, #3a7bd5, #00d2ff);
    color: #fff;
    font-size: 32rpx;
    font-weight: bold;
    border-radius: 50rpx;
    text-align: center;
    box-shadow: 0 8rpx 30rpx rgba(58, 123, 213, 0.3);
    transition: all 0.3s;
    position: relative;
    overflow: hidden;
    
    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
      transition: all 0.6s;
    }
    
    &:active {
      transform: translateY(2rpx);
      box-shadow: 0 4rpx 15rpx rgba(58, 123, 213, 0.2);
      
      &::before {
        left: 100%;
      }
    }
  }
}

.notice {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
  
  .notice-title {
    font-size: 28rpx;
    color: #888;
    margin-bottom: 20rpx;
    display: flex;
    align-items: center;
    
    &::before {
      content: '';
      width: 8rpx;
      height: 28rpx;
      background: #3a7bd5;
      margin-right: 16rpx;
      border-radius: 4rpx;
    }
  }
  
  .notice-item {
    font-size: 26rpx;
    color: #999;
    margin-bottom: 16rpx;
    line-height: 1.6;
    padding-left: 24rpx;
    position: relative;
    
    &::before {
      content: '•';
      position: absolute;
      left: 0;
      color: #3a7bd5;
    }
  }
}
</style> 