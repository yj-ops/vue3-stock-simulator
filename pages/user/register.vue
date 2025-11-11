<template>
  <view class="container">
    <view class="background-decoration"></view>
    
    <view class="header">
      <view class="back-btn" @click="goBack">
        <u-icon name="arrow-left" size="40" color="#1890ff"></u-icon>
      </view>
      <text class="title">注册账号</text>
    </view>
    
    <view class="form-area">
      <view class="form-item">
        <view class="input-wrapper">
          <u-icon name="account" size="40" color="#1890ff"></u-icon>
          <input 
            class="form-input" 
            v-model="formData.username" 
            placeholder="请输入用户名" 
            placeholder-class="placeholder"
          />
        </view>
      </view>
      
      <view class="form-item">
        <view class="input-wrapper">
          <u-icon name="lock" size="40" color="#1890ff"></u-icon>
          <input 
            class="form-input" 
            v-model="formData.password" 
            type="password" 
            placeholder="请输入密码" 
            placeholder-class="placeholder"
          />
        </view>
      </view>
      
      <view class="form-item">
        <view class="input-wrapper">
          <u-icon name="lock-fill" size="40" color="#1890ff"></u-icon>
          <input 
            class="form-input" 
            v-model="formData.confirmPassword" 
            type="password" 
            placeholder="请再次输入密码" 
            placeholder-class="placeholder"
          />
        </view>
      </view>
      
      <view class="agreement">
        <checkbox :checked="agreePolicy" @click="agreePolicy = !agreePolicy" color="#1890ff" />
        <text class="agreement-text">
          我已阅读并同意
          <text class="link" @click="showPolicy">《用户协议》</text>
          和
          <text class="link" @click="showPolicy">《隐私政策》</text>
        </text>
      </view>
      
      <button class="submit-btn" @click="handleRegister" :disabled="isLoading || !agreePolicy">
        {{ isLoading ? '注册中...' : '注册' }}
      </button>
      
      <view class="login-link">
        <text>已有账号? </text>
        <text class="link" @click="goToLogin">立即登录</text>
      </view>
    </view>
  </view>
</template>

<script>
import { setStorage, STORAGE_KEYS } from '@/utils/storage';

export default {
  data() {
    return {
      formData: {
        username: '',
        password: '',
        confirmPassword: ''
      },
      agreePolicy: false,
      isLoading: false
    }
  },
  methods: {
    /**
     * 返回上一页
     */
    goBack() {
      uni.navigateBack();
    },
    
    /**
     * 处理注册
     */
    async handleRegister() {
      // 表单验证
      if (!this.formData.username || !this.formData.username.trim()) {
        uni.showToast({
          title: '请输入用户名',
          icon: 'none'
        });
        return;
      }
      
      if (!this.formData.password || this.formData.password.length < 6) {
        uni.showToast({
          title: '密码不能少于6位',
          icon: 'none'
        });
        return;
      }
      
      if (this.formData.password !== this.formData.confirmPassword) {
        uni.showToast({
          title: '两次密码输入不一致',
          icon: 'none'
        });
        return;
      }
      
      if (!this.agreePolicy) {
        uni.showToast({
          title: '请先同意用户协议和隐私政策',
          icon: 'none'
        });
        return;
      }
      
      this.isLoading = true;
      
      try {
        // 调用云函数注册
        const res = await uniCloud.callFunction({
          name: 'user-login',
          data: {
            action: 'register',
            username: this.formData.username.trim(),
            password: this.formData.password
          }
        });
        
        const result = res.result;
        
        if (result.code === 200) {
          // 注册成功，保存用户信息
          const userData = {
            userId: result.data.userId,
            username: result.data.username,
            token: result.data.token,
            tokenExpired: result.data.tokenExpired
          };
          
          // 保存到本地存储
          setStorage(STORAGE_KEYS.TOKEN, userData);
          
          uni.showToast({
            title: '注册成功',
            icon: 'success'
          });
          
          // 延迟跳转到首页
          setTimeout(() => {
            uni.switchTab({
              url: '/pages/index/index'
            });
          }, 1500);
        } else {
          uni.showToast({
            title: result.message || '注册失败',
            icon: 'none'
          });
        }
      } catch (error) {
        console.error('注册错误:', error);
        uni.showToast({
          title: '网络错误，请稍后再试',
          icon: 'none'
        });
      } finally {
        this.isLoading = false;
      }
    },
    
    /**
     * 跳转到登录页面
     */
    goToLogin() {
      uni.navigateBack();
    },
    
    /**
     * 显示用户协议和隐私政策
     */
    showPolicy() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none'
      });
    }
  }
}
</script>

<style lang="scss" scoped>
.container {
  min-height: 100vh;
  padding: 0 40rpx 40rpx;
  background: linear-gradient(135deg, #f6f9fc, #ffffff);
  position: relative;
  overflow: hidden;
}

.background-decoration {
  position: absolute;
  top: -300rpx;
  right: -300rpx;
  width: 800rpx;
  height: 800rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(58, 123, 213, 0.1), rgba(0, 210, 255, 0.05));
  z-index: 1;
  
  &::after {
    content: '';
    position: absolute;
    bottom: -200rpx;
    left: -500rpx;
    width: 600rpx;
    height: 600rpx;
    border-radius: 50%;
    background: linear-gradient(135deg, rgba(58, 123, 213, 0.08), rgba(0, 210, 255, 0.04));
  }
}

.header {
  display: flex;
  align-items: center;
  height: 140rpx;
  position: relative;
  z-index: 2;
  
  .back-btn {
    width: 80rpx;
    height: 80rpx;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .title {
    flex: 1;
    text-align: center;
    font-size: 42rpx;
    font-weight: bold;
    background: linear-gradient(90deg, #3a7bd5, #00d2ff);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin-right: 80rpx;
    letter-spacing: 4rpx;
  }
}

.form-area {
  padding-top: 40rpx;
  z-index: 2;
  position: relative;
  
  .form-item {
    margin-bottom: 40rpx;
    
    .input-wrapper {
      display: flex;
      align-items: center;
      background-color: rgba(255, 255, 255, 0.8);
      border-radius: 50rpx;
      padding: 0 30rpx;
      height: 100rpx;
      box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.05);
      transition: all 0.3s;
      border: 1px solid rgba(58, 123, 213, 0.1);
      
      &:focus-within {
        box-shadow: 0 8rpx 30rpx rgba(58, 123, 213, 0.15);
        border: 1px solid rgba(58, 123, 213, 0.3);
        transform: translateY(-2rpx);
      }
      
      .form-input {
        flex: 1;
        height: 100rpx;
        font-size: 30rpx;
        padding: 0 20rpx;
        color: #333;
      }
      
      .placeholder {
        color: #aaa;
      }
    }
  }
  
  .agreement {
    display: flex;
    align-items: flex-start;
    margin-bottom: 60rpx;
    padding: 0 10rpx;
    
    .agreement-text {
      font-size: 26rpx;
      color: #888;
      margin-left: 10rpx;
      line-height: 1.6;
    }
    
    .link {
      color: #3a7bd5;
      font-weight: 500;
      transition: color 0.3s;
      
      &:active {
        color: #00d2ff;
      }
    }
  }
  
  .submit-btn {
    width: 100%;
    height: 100rpx;
    line-height: 100rpx;
    background: linear-gradient(90deg, #3a7bd5, #00d2ff);
    color: #fff;
    font-size: 32rpx;
    font-weight: bold;
    border-radius: 50rpx;
    margin-bottom: 50rpx;
    box-shadow: 0 10rpx 30rpx rgba(58, 123, 213, 0.3);
    letter-spacing: 4rpx;
    position: relative;
    overflow: hidden;
    transition: all 0.3s;
    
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
      transform: scale(0.98);
      box-shadow: 0 5rpx 15rpx rgba(58, 123, 213, 0.2);
      
      &::before {
        left: 100%;
      }
    }
    
    &[disabled] {
      background: linear-gradient(90deg, #ccc, #ddd);
      box-shadow: none;
    }
  }
  
  .login-link {
    text-align: center;
    font-size: 28rpx;
    color: #888;
    margin-top: 30rpx;
    
    .link {
      color: #3a7bd5;
      font-weight: 500;
      transition: color 0.3s;
      
      &:active {
        color: #00d2ff;
      }
    }
  }
}
</style> 