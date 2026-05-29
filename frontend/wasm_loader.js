class WasmLoader {
    constructor() {
        this.wasm = null;
        this.isReady = false;
        this.onReadyCallbacks = [];
        this._bufferPtr = 0;
        this._bufferLen = 0;
        this._originalPtr = 0;
        this._originalLen = 0;
    }

    async init() {
        return new Promise((resolve, reject) => {
            if (this.isReady) {
                resolve(this.wasm);
                return;
            }

            const wasm_path = 'lsb_stegano_bg.wasm';

            wasm_bindgen(wasm_path)
                .then(() => {
                    this.wasm = wasm_bindgen;
                    this.isReady = true;
                    console.log('✅ WebAssembly 模块加载成功');
                    
                    this.onReadyCallbacks.forEach(cb => cb(this.wasm));
                    this.onReadyCallbacks = [];
                    
                    resolve(this.wasm);
                })
                .catch(err => {
                    console.error('❌ WebAssembly 模块加载失败:', err);
                    reject(err);
                });
        });
    }

    onReady(callback) {
        if (this.isReady) {
            callback(this.wasm);
        } else {
            this.onReadyCallbacks.push(callback);
        }
    }

    _getWasmMemoryView() {
        return new Uint8Array(this.wasm.memory.buffer);
    }

    _allocAndWrite(pixels) {
        if (pixels.length > this._bufferLen || this._bufferPtr === 0) {
            this._bufferPtr = this.wasm.alloc_pixel_buffer(pixels.length);
            this._bufferLen = pixels.length;
        }
        const view = this._getWasmMemoryView();
        view.set(pixels, this._bufferPtr);
    }

    _readBack(pixels) {
        const view = this._getWasmMemoryView();
        pixels.set(view.subarray(this._bufferPtr, this._bufferPtr + pixels.length));
    }

    hideText(pixels, text) {
        if (!this.isReady) {
            throw new Error('WebAssembly 模块未加载完成');
        }

        this._allocAndWrite(pixels);

        const result = this.wasm.hide_text_in_buffer(pixels.length, text);

        if (result.success()) {
            this._readBack(pixels);
        }

        return result;
    }

    extractText(pixels) {
        if (!this.isReady) {
            throw new Error('WebAssembly 模块未加载完成');
        }

        this._allocAndWrite(pixels);

        return this.wasm.extract_text_from_buffer(pixels.length);
    }

    getMaxCapacity(pixels) {
        if (!this.isReady) {
            throw new Error('WebAssembly 模块未加载完成');
        }
        return this.wasm.get_capacity_for_size(pixels.length);
    }

    hasHiddenMessage(pixels) {
        if (!this.isReady) {
            throw new Error('WebAssembly 模块未加载完成');
        }

        this._allocAndWrite(pixels);

        return this.wasm.has_hidden_in_buffer(pixels.length);
    }

    _allocAndWriteOriginal(originalPixels) {
        if (originalPixels.length > this._originalLen || this._originalPtr === 0) {
            this._originalPtr = this.wasm.alloc_original_buffer(originalPixels.length);
            this._originalLen = originalPixels.length;
        }
        const view = this._getWasmMemoryView();
        view.set(originalPixels, this._originalPtr);
    }

    computeQualityMetrics(originalPixels, stegoPixels) {
        if (!this.isReady) {
            throw new Error('WebAssembly 模块未加载完成');
        }

        if (originalPixels.length !== stegoPixels.length) {
            throw new Error('两张图片尺寸不一致');
        }

        this._allocAndWriteOriginal(originalPixels);

        this._allocAndWrite(stegoPixels);

        const result = this.wasm.compute_quality_metrics(stegoPixels.length);

        return {
            ssim: result.ssim(),
            psnr: result.psnr(),
            mse: result.mean_squared_error()
        };
    }
}

const wasmLoader = new WasmLoader();

wasmLoader.init().catch(err => {
    console.error('初始化失败:', err);
});
