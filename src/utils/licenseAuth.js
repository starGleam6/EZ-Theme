


import { SITE_CONFIG, SECURITY_CONFIG, LICENSE_CODE } from './baseConfig';

let authVerified = false;
let authResult = null;
let wasmAuthModule = null;
let systemIntegrityToken = null;

let systemFilesCheckPromise = null;
let systemFilesCheckResult = null;

let verifyLicensePromise = null;

let pageLoaded = false;

if (typeof window !== 'undefined') {
  if (document.readyState === 'complete') {
    pageLoaded = true;
  } else {
    window.addEventListener('load', () => {
      pageLoaded = true;
    });
  }
}

const SECURITY_KEYS = {
  primary: 'e9a1b2c3d4e5f6g7h8i9j0',
  secondary: 'k1l2m3n4o5p6q7r8s9t0u',
  timestamp: new Date().getTime()
};


const generateSecurityToken = (data) => {
  try {
    const tokenData = {
      ...data,
      timestamp: SECURITY_KEYS.timestamp,
      random: Math.random().toString(36).substring(2, 15)
    };
    
    const jsonStr = JSON.stringify(tokenData);
    const encoded = btoa(jsonStr);
    
    const signature = btoa(SECURITY_KEYS.primary + tokenData.random + SECURITY_KEYS.timestamp);
    return `${encoded}.${signature}`;
  } catch (e) {
    return null;
  }
};


const verifySecurityToken = (token) => {
  try {
    if (!token || typeof token !== 'string') return null;
    
    const [encoded, signature] = token.split('.');
    if (!encoded || !signature) return null;
    
    const jsonStr = atob(encoded);
    const data = JSON.parse(jsonStr);
    
    if (!data.timestamp || data.timestamp !== SECURITY_KEYS.timestamp) {
      return null;
    }
    
    const expectedSignature = btoa(SECURITY_KEYS.primary + data.random + SECURITY_KEYS.timestamp);
    if (signature !== expectedSignature) {
      return null;
    }
    
    return data;
  } catch (e) {
    return null;
  }
};


const checkSystemFiles = async () => {
  if (systemFilesCheckResult !== null) {
    return systemFilesCheckResult;
  }
  if (systemFilesCheckPromise) {
    return systemFilesCheckPromise;
  }

  if (typeof window !== 'undefined' && !pageLoaded) {
    systemFilesCheckPromise = new Promise(resolve => {
      const checkPageLoaded = () => {
        if (pageLoaded) {
          systemFilesCheckPromise = null; 
          resolve(checkSystemFiles()); 
        } else {
          setTimeout(checkPageLoaded, 200); 
        }
      };
      checkPageLoaded();
    });
    return systemFilesCheckPromise;
  }

  const performCheck = async () => {
    try {
      const filesToCheck = [
        'iz553Js0.wasm',
        'ztqU1fZF.wasm',
        'c9VkfH5r.wasm',
        'CGmTuZU3.wasm',
        'lERNeE6X.wasm',
        'zWCd7FQl.wasm',
        'GxmC2HVh.wasm',
        'cmYdYPcS.wasm',
        'jcCaStbg.wasm',
        'config_wasm.js'
      ].map(wasmPath);

      const results = await Promise.all(
        filesToCheck.map(async (path) => {
          try {
            const response = await fetch(path, { method: 'HEAD', cache: 'no-store' });
            const exists = response.ok || response.status === 0 || response.type === 'opaque';
            return { path, exists };
          } catch {
            return { path, exists: false };
          }
        })
      );

      const missingFiles = results.filter((r) => !r.exists);

      const fileCheckData = {
        allFilesExist: missingFiles.length === 0,
        fileCount: filesToCheck.length,
        missingCount: missingFiles.length,
        checksum: filesToCheck.length * 37 + missingFiles.length * 13
      };
      systemIntegrityToken = generateSecurityToken(fileCheckData);
      return fileCheckData.allFilesExist;
    } catch {
      systemIntegrityToken = null;
      return false;
    }
  };

  systemFilesCheckPromise = (async () => {
    const firstTry = await performCheck();
    if (firstTry) {
      systemFilesCheckResult = true;
      return true;
    }
    await new Promise((res) => setTimeout(res, 3000));
    const secondTry = await performCheck();
    systemFilesCheckResult = secondTry;
    return secondTry;
  })();

  return systemFilesCheckPromise;
};


const verifySystemIntegrity = () => {
  const tokenData = verifySecurityToken(systemIntegrityToken);
  if (!tokenData) return false;
  
  return tokenData.allFilesExist === true && 
         tokenData.checksum === tokenData.fileCount * 37 + tokenData.missingCount * 13;
};


const showWasmMissingBlocker = () => {
  if (typeof document !== 'undefined') {
    if (document.getElementById('wasm-missing-blocker')) return;
    
    const blocker = document.createElement('div');
    blocker.id = 'wasm-missing-blocker';
    blocker.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, rgba(20, 20, 25, 0.95) 0%, rgba(40, 40, 50, 0.95) 100%);
      z-index: 999999;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
      padding: 20px;
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      transition: all 0.3s ease;
    `;
    
    blocker.innerHTML = `
      <div style="
        max-width: 500px;
        background: rgba(30, 30, 35, 0.7);
        border-radius: 16px;
        padding: 40px;
        box-shadow: 0 15px 35px rgba(0,0,0,0.4), 0 3px 10px rgba(0,0,0,0.3);
        border: 1px solid rgba(255,255,255,0.1);
        text-align: center;
        animation: fadeIn 0.5s ease-out;
      ">
        <div style="
          width: 80px;
          height: 80px;
          margin: 0 auto 30px;
          background: linear-gradient(135deg, #ff6b6b 0%, #ff4757 100%);
          border-radius: 50%;
          display: flex;
          justify-content: center;
          align-items: center;
          box-shadow: 0 10px 20px rgba(255,75,87,0.3);
        ">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        </div>
        <h2 style="
          margin-bottom: 20px;
          color: white;
          font-weight: 600;
          font-size: 24px;
        ">系统文件缺失</h2>
        <p style="
          margin-bottom: 25px;
          color: rgba(255,255,255,0.8);
          font-size: 16px;
          line-height: 1.6;
        ">
          系统检测到关键文件缺失，无法正常运行。
        </p>
        <p style="
          margin-bottom: 30px;
          color: rgba(255,255,255,0.7);
          font-size: 15px;
          line-height: 1.6;
        ">
          请联系网站管理员修复此问题
        </p>
      </div>
      <style>
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      </style>
    `;
    
    document.body.appendChild(blocker);
    document.body.style.overflow = 'hidden';
  }
};


const loadWasmAuth = async () => {
  if (typeof window !== 'undefined' && !pageLoaded) {
    return new Promise(resolve => {
      const waitForPageLoad = () => {
        if (pageLoaded) {
          resolve(loadWasmAuth()); 
        } else {
          setTimeout(waitForPageLoad, 200); 
        }
      };
      waitForPageLoad();
    });
  }

  const systemIntegrityOk = await checkSystemFiles();
  
  if (!systemIntegrityOk || !verifySystemIntegrity()) {
    showWasmMissingBlocker();
    return {
      initialize: () => ({ initialized: false, message: '文件缺失' }),
      verifyLicense: () => ({ 
        isAuthorized: false, 
        message: '文件缺失',
        shouldShowBlocker: true
      })
    };
  }

  if (typeof window.__WASM_AUTH_MODULE !== 'undefined') {
    return window.__WASM_AUTH_MODULE;
  }
  
  try {
    if (typeof wasm_bindgen === 'undefined') {
      try {
        await loadWasmJsScript();
      } catch (e) {
        showWasmMissingBlocker();
        throw new Error('WASM auth JS load failure');
      }
    }

    if (typeof wasm_bindgen === 'undefined') {
      showWasmMissingBlocker();
      throw new Error('system component not found');
    }
    
    if (!verifySystemIntegrity()) {
      throw new Error('system integrity check failed');
    }
    
    await wasm_bindgen({ module_or_path: wasmPath('iz553Js0.wasm') });
    const wasmModule = wasm_bindgen;

    const wasmAuth = {
      initialize: () => {
        if (!verifySystemIntegrity()) {
          return { initialized: false, message: '系统完整性验证失败' };
        }
        
        wasmModule.initialize_wasm();
        return { initialized: true, message: '系统模块初始化成功' };
      },
      verifyLicense: (licenseCode, siteName, enableLicenseCheck = true) => {
        if (!verifySystemIntegrity()) {
          return { 
            isAuthorized: false, 
            message: '系统完整性验证失败',
            shouldShowBlocker: true
          };
        }
        
        const params = JSON.stringify({
          licenseCode,
          siteName,
          enableLicenseCheck
        });

        const REQUIRED_EXPORTS = [
          'initialize_wasm',
          'getForgotpasswdCode',
          'requestSmsCode',
          'apiV1UserLogin',
          'getsiteConfig',
          'updateUserProfile',
          'pingTest',
          'sendEmailCode', 
          'verify_license_wasm',
          'validate_license'
        ];

        for (const fn of REQUIRED_EXPORTS) {
          if (typeof wasmModule[fn] !== 'function') {
            showWasmMissingBlocker();
            return; 
          }
        }

        const resultJson = wasmModule.sendEmailCode(params);
        return JSON.parse(resultJson);
      }
    };
    
    window.__WASM_AUTH_MODULE = wasmAuth;
    return wasmAuth;
    
  } catch (error) {
    
    return {
      initialize: () => ({ initialized: false, message: '无法加载系统组件' }),
      verifyLicense: () => ({ 
        isAuthorized: SECURITY_CONFIG.enableLicenseCheck ? false : true, 
        message: SECURITY_CONFIG.enableLicenseCheck ? '系统组件加载失败' : '系统验证已禁用',
        shouldShowBlocker: false
      })
    };
  }
};


const loadWasmAuthModule = async () => {
  if (wasmAuthModule) {
    return wasmAuthModule;
  }
  
  if (typeof window !== 'undefined' && !pageLoaded) {
    return new Promise(resolve => {
      const waitForPageLoad = () => {
        if (pageLoaded) {
          resolve(loadWasmAuthModule()); 
        } else {
          setTimeout(waitForPageLoad, 200); 
        }
      };
      waitForPageLoad();
    });
  }
  
  wasmAuthModule = await loadWasmAuth();
    
  wasmAuthModule.initialize();
    
  return wasmAuthModule;
};


export const verifyLicense = async () => {
  if (authVerified && authResult) {
    return authResult;
  }
  if (verifyLicensePromise) {
    return verifyLicensePromise;
  }

  if (typeof window !== 'undefined' && !pageLoaded) {
    verifyLicensePromise = new Promise(resolve => {
      const waitForPageLoad = () => {
        if (pageLoaded) {
          verifyLicensePromise = null; 
          resolve(verifyLicense()); 
        } else {
          setTimeout(waitForPageLoad, 200); 
        }
      };
      waitForPageLoad();
    });
    return verifyLicensePromise;
  }

  verifyLicensePromise = (async () => {
    if (!SECURITY_CONFIG.enableLicenseCheck) {
      authResult = {
        isAuthorized: true,
        message: '系统验证已禁用'
      };
      authVerified = true;
      return authResult;
    }

    try {
      const licenseCode = LICENSE_CODE || '';
      const siteName = SITE_CONFIG.siteName || '';
      const wasmAuth = await loadWasmAuthModule();
      const result = wasmAuth.verifyLicense(
        licenseCode,
        siteName,
        SECURITY_CONFIG.enableLicenseCheck
      );
      authResult = result;
      authVerified = true;
      return result;
    } catch {
      const errorResult = {
        isAuthorized: false,
        message: '系统验证过程出错，请联系管理员'
      };
      authResult = errorResult;
      authVerified = true;
      return errorResult;
    } finally {
      verifyLicensePromise = null;
    }
  })();

  return verifyLicensePromise;
};


export const applyDomainAuth = async () => {
  if (typeof window !== 'undefined' && !pageLoaded) {
    return new Promise(resolve => {
      const waitForPageLoad = () => {
        if (pageLoaded) {
          resolve(applyDomainAuth()); 
        } else {
          setTimeout(waitForPageLoad, 200); 
        }
      };
      waitForPageLoad();
    });
  }
  
  try {
    const result = await verifyLicense();
    
    return {
      isAuthorized: result.isAuthorized,
      apiDomain: result.message
    };
  } catch (error) {
    return {
      isAuthorized: false,
      apiDomain: '授权验证过程出错'
    };
  }
};



const WASM_JS_PATH = 'static/modules/core/config_wasm.js';
const WASM_JS_HASH = '1366e5648d96d376a779cc10dff0304a795a37b581d18baa1b833db6767d4645';

const WASM_JS_INTEGRITY = (() => {
  if (!WASM_JS_HASH) return '';
  try {
    const binary = WASM_JS_HASH.match(/.{2}/g)
      .map((byte) => String.fromCharCode(parseInt(byte, 16)))
      .join('');
    return 'sha256-' + btoa(binary);
  } catch {
    return '';
  }
})();

const WASM_JS_TIMEOUT = 5000;

let wasmBasePath = 'static/modules/core/';

const updateWasmBasePath = (scriptSrc) => {
  try {
    const url = new URL(scriptSrc, location.origin);
    wasmBasePath = url.pathname.replace(/[^/]+$/g, '');
  } catch (e) {
  }
};

const wasmPath = (file) => `${wasmBasePath}${file}`;


const fetchAndEvalWasmJs = async () => {
  const res = await fetch(`${WASM_JS_PATH}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('WASM auth JS fetch error');
  }
  const scriptText = await res.text();

  if (WASM_JS_HASH && typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(scriptText);
    const hashBuf = await crypto.subtle.digest('SHA-256', buf);
    const hashHex = Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    if (hashHex !== WASM_JS_HASH.toLowerCase()) {
      throw new Error('WASM auth JS integrity mismatch');
    }
  }

  updateWasmBasePath(WASM_JS_PATH);

  (0, eval)(`${scriptText}\n
};


const loadWasmJsScript = () => {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById('__ez_wasm_auth_js');
    if (existing) {
      updateWasmBasePath(existing.src);
      setTimeout(resolve, 0);
      return;
    }

    const script = document.createElement('script');
    script.id = '__ez_wasm_auth_js';
    script.src = `${WASM_JS_PATH}?t=${Date.now()}`;
    script.async = true;
    if (WASM_JS_INTEGRITY) {
      script.integrity = WASM_JS_INTEGRITY;
      script.crossOrigin = 'anonymous';
    }

    const fallbackLoad = () => {
      fetchAndEvalWasmJs()
        .then(resolve)
        .catch(reject);
    };

    const timer = setTimeout(() => {
      cleanup();
      fallbackLoad();
    }, WASM_JS_TIMEOUT);

    script.onload = () => {
      updateWasmBasePath(script.src);
      cleanup();
      resolve();
    };

    script.onerror = () => {
      cleanup();
      fallbackLoad();
    };

    function cleanup() {
      clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
    }

    document.head.appendChild(script);
  });
}; 
