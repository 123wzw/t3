const SSIM_THRESHOLD = 0.98;
const PSNR_THRESHOLD = 35.0;

class SteganoUI {
    constructor() {
        this.currentEncodeImage = null;
        this.currentDecodeImage = null;
        this.currentOriginalImage = null;
        this.encodeCanvas = document.createElement('canvas');
        this.decodeCanvas = document.createElement('canvas');
        this.originalCanvas = document.createElement('canvas');
        this.encodeCtx = this.encodeCanvas.getContext('2d', { willReadFrequently: true });
        this.decodeCtx = this.decodeCanvas.getContext('2d', { willReadFrequently: true });
        this.originalCtx = this.originalCanvas.getContext('2d', { willReadFrequently: true });
        this.maxCapacity = 0;
        this.qualityVerified = false;
        this.qualityPassed = false;
        
        this.init();
    }

    init() {
        this.setupTabs();
        this.setupDragAndDrop();
        this.setupFileInputs();
        this.setupButtons();
        this.setupTextInput();
        
        wasmLoader.onReady(() => {
            console.log('🎯 UI 准备就绪，WASM 已加载');
        });
    }

    setupTabs() {
        const tabs = document.querySelectorAll('.tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const targetTab = tab.dataset.tab;
                
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                document.querySelectorAll('.tab-content').forEach(content => {
                    content.classList.remove('active');
                });
                document.getElementById(targetTab).classList.add('active');
            });
        });
    }

    setupDragAndDrop() {
        const encodeArea = document.getElementById('uploadAreaEncode');
        const decodeArea = document.getElementById('uploadAreaDecode');
        const originalArea = document.getElementById('uploadAreaOriginal');
        
        this.setupDragEvents(encodeArea, 'encode');
        this.setupDragEvents(decodeArea, 'decode');
        this.setupDragEvents(originalArea, 'original');
    }

    setupDragEvents(area, mode) {
        area.addEventListener('dragover', (e) => {
            e.preventDefault();
            area.classList.add('dragover');
        });

        area.addEventListener('dragleave', (e) => {
            e.preventDefault();
            area.classList.remove('dragover');
        });

        area.addEventListener('drop', (e) => {
            e.preventDefault();
            area.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFile(files[0], mode);
            }
        });

        area.addEventListener('click', () => {
            document.getElementById(`fileInput${mode.charAt(0).toUpperCase() + mode.slice(1)}`).click();
        });
    }

    setupFileInputs() {
        const encodeInput = document.getElementById('fileInputEncode');
        const decodeInput = document.getElementById('fileInputDecode');
        const originalInput = document.getElementById('fileInputOriginal');
        
        encodeInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFile(e.target.files[0], 'encode');
            }
        });

        decodeInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFile(e.target.files[0], 'decode');
            }
        });

        originalInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFile(e.target.files[0], 'original');
            }
        });
    }

    async handleFile(file, mode) {
        if (!file.type.includes('png')) {
            this.showError(mode === 'original' ? 'decode' : mode, '请上传 PNG 格式的图片');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.processImage(img, file.name, mode);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    processImage(img, filename, mode) {
        let canvas, ctx, previewId, btnId;
        
        if (mode === 'encode') {
            canvas = this.encodeCanvas;
            ctx = this.encodeCtx;
            previewId = 'imagePreviewEncode';
            btnId = 'encodeBtn';
        } else if (mode === 'decode') {
            canvas = this.decodeCanvas;
            ctx = this.decodeCtx;
            previewId = 'imagePreviewDecode';
            btnId = 'decodeBtn';
        } else if (mode === 'original') {
            canvas = this.originalCanvas;
            ctx = this.originalCtx;
            previewId = 'imagePreviewOriginal';
            btnId = 'verifyBtn';
        }
        
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        
        if (mode === 'encode') {
            this.currentEncodeImage = { img, filename };
            this.calculateCapacity();
        } else if (mode === 'decode') {
            this.currentDecodeImage = { img, filename };
        } else if (mode === 'original') {
            this.currentOriginalImage = { img, filename };
        }
        
        const preview = document.getElementById(previewId);
        preview.innerHTML = `
            <img src="${img.src}" alt="预览图片">
            <div class="image-info">
                ${filename} · ${img.width} × ${img.height} 像素
            </div>
        `;
        
        this.qualityVerified = false;
        this.updateVerifyButton();
        
        if (mode === 'decode') {
            this.checkForHiddenMessage();
        }
    }

    updateVerifyButton() {
        const verifyBtn = document.getElementById('verifyBtn');
        const decodeBtn = document.getElementById('decodeBtn');
        
        const canVerify = this.currentOriginalImage && this.currentDecodeImage;
        verifyBtn.disabled = !canVerify;
        
        if (canVerify) {
            const originalSize = this.originalCanvas.width * this.originalCanvas.height;
            const decodeSize = this.decodeCanvas.width * this.decodeCanvas.height;
            
            if (originalSize !== decodeSize) {
                verifyBtn.disabled = true;
                this.showQualityWarning(
                    false,
                    '图片尺寸不一致',
                    `原图 (${this.originalCanvas.width}×${this.originalCanvas.height}) 和 含密图 (${this.decodeCanvas.width}×${this.decodeCanvas.height}) 尺寸不同，无法进行视觉无损校验。`
                );
                return;
            }
        }
        
        if (!this.qualityVerified) {
            decodeBtn.disabled = true;
        }
    }

    calculateCapacity() {
        const imageData = this.encodeCtx.getImageData(0, 0, this.encodeCanvas.width, this.encodeCanvas.height);
        this.maxCapacity = wasmLoader.getMaxCapacity(imageData.data);
        
        const preview = document.getElementById('imagePreviewEncode');
        const capacityInfo = document.createElement('div');
        capacityInfo.className = 'capacity-info';
        capacityInfo.textContent = `📦 最大可隐藏: ${this.maxCapacity} 字符`;
        preview.appendChild(capacityInfo);
        
        this.updateCharCount();
    }

    checkForHiddenMessage() {
        const imageData = this.decodeCtx.getImageData(0, 0, this.decodeCanvas.width, this.decodeCanvas.height);
        const hasMessage = wasmLoader.hasHiddenMessage(imageData.data);
        
        if (hasMessage) {
            const preview = document.getElementById('imagePreviewDecode');
            const hasMsgInfo = document.createElement('div');
            hasMsgInfo.className = 'capacity-info';
            hasMsgInfo.style.background = '#e3f2fd';
            hasMsgInfo.style.color = '#1565c0';
            hasMsgInfo.textContent = '🔍 检测到隐藏消息';
            preview.appendChild(hasMsgInfo);
        }
    }

    setupButtons() {
        const encodeBtn = document.getElementById('encodeBtn');
        const decodeBtn = document.getElementById('decodeBtn');
        const verifyBtn = document.getElementById('verifyBtn');
        
        encodeBtn.addEventListener('click', () => this.encodeMessage());
        decodeBtn.addEventListener('click', () => this.decodeMessage());
        verifyBtn.addEventListener('click', () => this.verifyQuality());
    }

    setupTextInput() {
        const textarea = document.getElementById('secretText');
        textarea.addEventListener('input', () => this.updateCharCount());
    }

    updateCharCount() {
        const textarea = document.getElementById('secretText');
        const charCount = document.getElementById('charCount');
        const count = new TextEncoder().encode(textarea.value).length;
        
        charCount.textContent = `${count} 字符`;
        charCount.classList.remove('warning', 'error');
        
        if (count > this.maxCapacity) {
            charCount.classList.add('error');
        } else if (count > this.maxCapacity * 0.8) {
            charCount.classList.add('warning');
        }
    }

    async verifyQuality() {
        if (!this.currentOriginalImage || !this.currentDecodeImage) {
            this.showError('decode', '请先上传原图和含密图');
            return;
        }

        if (this.originalCanvas.width !== this.decodeCanvas.width || 
            this.originalCanvas.height !== this.decodeCanvas.height) {
            this.showQualityWarning(
                false,
                '图片尺寸不一致',
                `原图 (${this.originalCanvas.width}×${this.originalCanvas.height}) 和 含密图 (${this.decodeCanvas.width}×${this.decodeCanvas.height}) 尺寸不同，无法进行视觉无损校验。`
            );
            return;
        }

        const startTime = performance.now();
        
        this.showProgress('decode', '正在计算视觉质量指标...', 0);
        this.hideError('decode');
        this.hideQualityWarning();

        try {
            await this.sleep(10);
            
            const originalData = this.originalCtx.getImageData(0, 0, this.originalCanvas.width, this.originalCanvas.height);
            const stegoData = this.decodeCtx.getImageData(0, 0, this.decodeCanvas.width, this.decodeCanvas.height);
            
            this.showProgress('decode', '计算 SSIM 结构相似性...', 30);
            await this.sleep(10);

            const metrics = wasmLoader.computeQualityMetrics(originalData.data, stegoData.data);
            
            this.showProgress('decode', '校验完成', 100);

            const endTime = performance.now();
            const duration = (endTime - startTime).toFixed(2);

            this.qualityVerified = true;
            this.qualityPassed = metrics.ssim >= SSIM_THRESHOLD && metrics.psnr >= PSNR_THRESHOLD;

            this.displayQualityMetrics(metrics, duration);
            
            if (!this.qualityPassed) {
                const issues = [];
                if (metrics.ssim < SSIM_THRESHOLD) {
                    issues.push(`SSIM 指数 ${metrics.ssim.toFixed(4)} 低于阈值 ${SSIM_THRESHOLD}`);
                }
                if (metrics.psnr < PSNR_THRESHOLD) {
                    issues.push(`PSNR ${metrics.psnr.toFixed(2)}dB 低于阈值 ${PSNR_THRESHOLD}dB`);
                }
                
                this.showQualityWarning(
                    true,
                    '视觉无损校验失败',
                    `检测到图片可能被压缩或篡改：${issues.join('，')}。提取到的隐写信息可能已损坏。`
                );
            } else {
                this.hideQualityWarning();
                this.showSuccess('decode', `✅ 视觉无损校验通过！处理时间: ${duration}ms`);
            }

            document.getElementById('decodeBtn').disabled = false;

            setTimeout(() => {
                this.hideProgress('decode');
            }, 500);

        } catch (err) {
            this.showError('decode', err.message);
            this.hideProgress('decode');
            this.qualityVerified = false;
        }
    }

    displayQualityMetrics(metrics, duration) {
        const section = document.getElementById('verifySection');
        const container = document.getElementById('qualityMetrics');
        
        const ssimClass = metrics.ssim >= SSIM_THRESHOLD ? 'good' : 
                         metrics.ssim >= SSIM_THRESHOLD - 0.05 ? 'warning' : 'critical';
        const psnrClass = metrics.psnr >= PSNR_THRESHOLD ? 'good' : 
                         metrics.psnr >= PSNR_THRESHOLD - 5 ? 'warning' : 'critical';
        
        container.innerHTML = `
            <div class="metric-item ${ssimClass}">
                <span class="metric-label">SSIM:</span>${metrics.ssim.toFixed(4)}
                <span style="font-size: 0.8em; opacity: 0.7;">(阈值 ≥ ${SSIM_THRESHOLD})</span>
            </div>
            <div class="metric-item ${psnrClass}">
                <span class="metric-label">PSNR:</span>${metrics.psnr.toFixed(2)} dB
                <span style="font-size: 0.8em; opacity: 0.7;">(阈值 ≥ ${PSNR_THRESHOLD}dB)</span>
            </div>
            <div class="metric-item">
                <span class="metric-label">MSE:</span>${metrics.mse.toFixed(4)}
            </div>
            <div class="metric-item">
                <span class="metric-label">耗时:</span>${duration}ms
            </div>
        `;
        
        section.classList.add('show');
    }

    showQualityWarning(isCritical, title, details) {
        const warning = document.getElementById('qualityWarning');
        const titleEl = document.getElementById('warningTitle');
        const detailsEl = document.getElementById('warningDetails');
        
        warning.classList.remove('critical');
        if (isCritical) {
            warning.classList.add('critical');
        }
        
        titleEl.textContent = title;
        detailsEl.textContent = details;
        warning.classList.add('show');
    }

    hideQualityWarning() {
        document.getElementById('qualityWarning').classList.remove('show');
    }

    async encodeMessage() {
        const text = document.getElementById('secretText').value;
        
        if (!text.trim()) {
            this.showError('encode', '请输入要隐藏的文本');
            return;
        }

        const startTime = performance.now();
        
        this.showProgress('encode', '处理中...', 0);
        this.hideError('encode');
        this.hideSuccess('encode');

        try {
            await this.sleep(10);
            
            const imageData = this.encodeCtx.getImageData(0, 0, this.encodeCanvas.width, this.encodeCanvas.height);
            
            this.showProgress('encode', '正在隐藏消息...', 30);
            await this.sleep(10);

            const result = wasmLoader.hideText(imageData.data, text);
            
            if (!result.success()) {
                throw new Error(result.message());
            }

            this.showProgress('encode', '正在生成图片...', 70);
            await this.sleep(10);

            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = this.encodeCanvas.width;
            tempCanvas.height = this.encodeCanvas.height;
            const tempCtx = tempCanvas.getContext('2d');
            const newImageData = tempCtx.createImageData(tempCanvas.width, tempCanvas.height);
            newImageData.data.set(imageData.data);
            tempCtx.putImageData(newImageData, 0, 0);

            this.showProgress('encode', '完成！', 100);

            const endTime = performance.now();
            const duration = (endTime - startTime).toFixed(2);

            const link = document.createElement('a');
            link.download = 'stegano_' + this.currentEncodeImage.filename;
            link.href = tempCanvas.toDataURL('image/png');
            link.click();

            this.showSuccess('encode', `✅ 消息隐藏成功！处理时间: ${duration}ms`);
            
            setTimeout(() => {
                this.hideProgress('encode');
            }, 1000);

        } catch (err) {
            this.showError('encode', err.message);
            this.hideProgress('encode');
        }
    }

    async decodeMessage() {
        if (!this.qualityVerified) {
            this.showError('decode', '请先运行视觉无损校验');
            return;
        }

        if (!this.qualityPassed) {
            const confirmExtract = confirm('⚠️ 视觉无损校验未通过！图片可能被压缩或篡改，提取到的信息可能已损坏。\n\n是否仍要继续提取？');
            if (!confirmExtract) {
                return;
            }
        }

        const startTime = performance.now();
        
        this.showProgress('decode', '处理中...', 0);
        this.hideError('decode');
        document.getElementById('decodeResult').classList.remove('show');

        try {
            await this.sleep(10);
            
            const imageData = this.decodeCtx.getImageData(0, 0, this.decodeCanvas.width, this.decodeCanvas.height);
            
            this.showProgress('decode', '正在提取消息...', 50);
            await this.sleep(10);

            const result = wasmLoader.extractText(imageData.data);
            
            this.showProgress('decode', '完成！', 100);

            const endTime = performance.now();
            const duration = (endTime - startTime).toFixed(2);

            if (result.startsWith('ERROR:')) {
                throw new Error(result);
            }

            const resultSection = document.getElementById('decodeResult');
            document.getElementById('extractedText').textContent = result;
            resultSection.classList.add('show');

            const perfStats = document.createElement('div');
            perfStats.className = 'perf-stats';
            perfStats.textContent = `⏱️ 处理时间: ${duration}ms`;
            resultSection.appendChild(perfStats);

            setTimeout(() => {
                this.hideProgress('decode');
            }, 500);

        } catch (err) {
            this.showError('decode', err.message);
            this.hideProgress('decode');
        }
    }

    showProgress(mode, text, percent) {
        const container = document.getElementById(`progressContainer${mode.charAt(0).toUpperCase() + mode.slice(1)}`);
        const fill = document.getElementById(`progressFill${mode.charAt(0).toUpperCase() + mode.slice(1)}`);
        const textEl = document.getElementById(`progressText${mode.charAt(0).toUpperCase() + mode.slice(1)}`);
        
        container.style.display = 'block';
        fill.style.width = `${percent}%`;
        textEl.textContent = text;
    }

    hideProgress(mode) {
        const container = document.getElementById(`progressContainer${mode.charAt(0).toUpperCase() + mode.slice(1)}`);
        container.style.display = 'none';
    }

    showError(mode, message) {
        const errorEl = document.getElementById(`${mode}Error`);
        errorEl.textContent = '❌ ' + message;
        errorEl.classList.add('show');
    }

    hideError(mode) {
        const errorEl = document.getElementById(`${mode}Error`);
        errorEl.classList.remove('show');
    }

    showSuccess(mode, message) {
        const successEl = document.getElementById(`${mode}Success`);
        successEl.textContent = message;
        successEl.classList.add('show');
    }

    hideSuccess(mode) {
        const successEl = document.getElementById(`${mode}Success`);
        successEl.classList.remove('show');
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new SteganoUI();
});
