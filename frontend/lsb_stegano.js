let wasm_bindgen = (function(exports) {
    let script_src;
    if (typeof document !== 'undefined' && document.currentScript !== null) {
        script_src = new URL(document.currentScript.src, location.href).toString();
    }

    class QualityMetrics {
        static __wrap(ptr) {
            const obj = Object.create(QualityMetrics.prototype);
            obj.__wbg_ptr = ptr;
            QualityMetricsFinalization.register(obj, obj.__wbg_ptr, obj);
            return obj;
        }
        __destroy_into_raw() {
            const ptr = this.__wbg_ptr;
            this.__wbg_ptr = 0;
            QualityMetricsFinalization.unregister(this);
            return ptr;
        }
        free() {
            const ptr = this.__destroy_into_raw();
            wasm.__wbg_qualitymetrics_free(ptr, 0);
        }
        /**
         * @returns {number}
         */
        mean_squared_error() {
            const ret = wasm.qualitymetrics_mean_squared_error(this.__wbg_ptr);
            return ret;
        }
        /**
         * @returns {number}
         */
        psnr() {
            const ret = wasm.qualitymetrics_psnr(this.__wbg_ptr);
            return ret;
        }
        /**
         * @returns {number}
         */
        ssim() {
            const ret = wasm.qualitymetrics_ssim(this.__wbg_ptr);
            return ret;
        }
    }
    if (Symbol.dispose) QualityMetrics.prototype[Symbol.dispose] = QualityMetrics.prototype.free;
    exports.QualityMetrics = QualityMetrics;

    class SteganoResult {
        static __wrap(ptr) {
            const obj = Object.create(SteganoResult.prototype);
            obj.__wbg_ptr = ptr;
            SteganoResultFinalization.register(obj, obj.__wbg_ptr, obj);
            return obj;
        }
        __destroy_into_raw() {
            const ptr = this.__wbg_ptr;
            this.__wbg_ptr = 0;
            SteganoResultFinalization.unregister(this);
            return ptr;
        }
        free() {
            const ptr = this.__destroy_into_raw();
            wasm.__wbg_steganoresult_free(ptr, 0);
        }
        /**
         * @returns {string}
         */
        message() {
            let deferred1_0;
            let deferred1_1;
            try {
                const ret = wasm.steganoresult_message(this.__wbg_ptr);
                deferred1_0 = ret[0];
                deferred1_1 = ret[1];
                return getStringFromWasm0(ret[0], ret[1]);
            } finally {
                wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
            }
        }
        /**
         * @returns {boolean}
         */
        success() {
            const ret = wasm.steganoresult_success(this.__wbg_ptr);
            return ret !== 0;
        }
    }
    if (Symbol.dispose) SteganoResult.prototype[Symbol.dispose] = SteganoResult.prototype.free;
    exports.SteganoResult = SteganoResult;

    /**
     * @param {number} size
     * @returns {number}
     */
    function alloc_original_buffer(size) {
        const ret = wasm.alloc_original_buffer(size);
        return ret >>> 0;
    }
    exports.alloc_original_buffer = alloc_original_buffer;

    /**
     * @param {number} size
     * @returns {number}
     */
    function alloc_pixel_buffer(size) {
        const ret = wasm.alloc_pixel_buffer(size);
        return ret >>> 0;
    }
    exports.alloc_pixel_buffer = alloc_pixel_buffer;

    /**
     * @param {number} len
     * @returns {QualityMetrics}
     */
    function compute_quality_metrics(len) {
        const ret = wasm.compute_quality_metrics(len);
        return QualityMetrics.__wrap(ret);
    }
    exports.compute_quality_metrics = compute_quality_metrics;

    /**
     * @param {number} len
     * @returns {string}
     */
    function extract_text_from_buffer(len) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.extract_text_from_buffer(len);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    exports.extract_text_from_buffer = extract_text_from_buffer;

    /**
     * @param {number} len
     * @returns {number}
     */
    function get_capacity_for_size(len) {
        const ret = wasm.get_capacity_for_size(len);
        return ret >>> 0;
    }
    exports.get_capacity_for_size = get_capacity_for_size;

    /**
     * @returns {number}
     */
    function get_original_buffer_ptr() {
        const ret = wasm.get_original_buffer_ptr();
        return ret >>> 0;
    }
    exports.get_original_buffer_ptr = get_original_buffer_ptr;

    /**
     * @returns {number}
     */
    function get_pixel_buffer_ptr() {
        const ret = wasm.get_pixel_buffer_ptr();
        return ret >>> 0;
    }
    exports.get_pixel_buffer_ptr = get_pixel_buffer_ptr;

    /**
     * @param {number} len
     * @returns {boolean}
     */
    function has_hidden_in_buffer(len) {
        const ret = wasm.has_hidden_in_buffer(len);
        return ret !== 0;
    }
    exports.has_hidden_in_buffer = has_hidden_in_buffer;

    /**
     * @param {number} len
     * @param {string} text
     * @returns {SteganoResult}
     */
    function hide_text_in_buffer(len, text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.hide_text_in_buffer(len, ptr0, len0);
        return SteganoResult.__wrap(ret);
    }
    exports.hide_text_in_buffer = hide_text_in_buffer;

    function init() {
        wasm.init();
    }
    exports.init = init;
    function __wbg_get_imports() {
        const import0 = {
            __proto__: null,
            __wbg___wbindgen_throw_1506f2235d1bdba0: function(arg0, arg1) {
                throw new Error(getStringFromWasm0(arg0, arg1));
            },
            __wbg_error_78ff5b3a29b770e0: function(arg0) {
                console.error(arg0);
            },
            __wbg_log_cf2e968649f3384e: function(arg0) {
                console.log(arg0);
            },
            __wbindgen_cast_0000000000000001: function(arg0, arg1) {
                // Cast intrinsic for `Ref(String) -> Externref`.
                const ret = getStringFromWasm0(arg0, arg1);
                return ret;
            },
            __wbindgen_init_externref_table: function() {
                const table = wasm.__wbindgen_externrefs;
                const offset = table.grow(4);
                table.set(0, undefined);
                table.set(offset + 0, undefined);
                table.set(offset + 1, null);
                table.set(offset + 2, true);
                table.set(offset + 3, false);
            },
        };
        return {
            __proto__: null,
            "./lsb_stegano_bg.js": import0,
        };
    }

    const QualityMetricsFinalization = (typeof FinalizationRegistry === 'undefined')
        ? { register: () => {}, unregister: () => {} }
        : new FinalizationRegistry(ptr => wasm.__wbg_qualitymetrics_free(ptr, 1));
    const SteganoResultFinalization = (typeof FinalizationRegistry === 'undefined')
        ? { register: () => {}, unregister: () => {} }
        : new FinalizationRegistry(ptr => wasm.__wbg_steganoresult_free(ptr, 1));

    function getStringFromWasm0(ptr, len) {
        return decodeText(ptr >>> 0, len);
    }

    let cachedUint8ArrayMemory0 = null;
    function getUint8ArrayMemory0() {
        if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
            cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
        }
        return cachedUint8ArrayMemory0;
    }

    function passStringToWasm0(arg, malloc, realloc) {
        if (realloc === undefined) {
            const buf = cachedTextEncoder.encode(arg);
            const ptr = malloc(buf.length, 1) >>> 0;
            getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
            WASM_VECTOR_LEN = buf.length;
            return ptr;
        }

        let len = arg.length;
        let ptr = malloc(len, 1) >>> 0;

        const mem = getUint8ArrayMemory0();

        let offset = 0;

        for (; offset < len; offset++) {
            const code = arg.charCodeAt(offset);
            if (code > 0x7F) break;
            mem[ptr + offset] = code;
        }
        if (offset !== len) {
            if (offset !== 0) {
                arg = arg.slice(offset);
            }
            ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
            const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
            const ret = cachedTextEncoder.encodeInto(arg, view);

            offset += ret.written;
            ptr = realloc(ptr, len, offset, 1) >>> 0;
        }

        WASM_VECTOR_LEN = offset;
        return ptr;
    }

    let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
    cachedTextDecoder.decode();
    function decodeText(ptr, len) {
        return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
    }

    const cachedTextEncoder = new TextEncoder();

    if (!('encodeInto' in cachedTextEncoder)) {
        cachedTextEncoder.encodeInto = function (arg, view) {
            const buf = cachedTextEncoder.encode(arg);
            view.set(buf);
            return {
                read: arg.length,
                written: buf.length
            };
        };
    }

    let WASM_VECTOR_LEN = 0;

    let wasmModule, wasmInstance, wasm;
    function __wbg_finalize_init(instance, module) {
        wasmInstance = instance;
        wasm = instance.exports;
        wasmModule = module;
        cachedUint8ArrayMemory0 = null;
        wasm.__wbindgen_start();
        return wasm;
    }

    async function __wbg_load(module, imports) {
        if (typeof Response === 'function' && module instanceof Response) {
            if (typeof WebAssembly.instantiateStreaming === 'function') {
                try {
                    return await WebAssembly.instantiateStreaming(module, imports);
                } catch (e) {
                    const validResponse = module.ok && expectedResponseType(module.type);

                    if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                        console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                    } else { throw e; }
                }
            }

            const bytes = await module.arrayBuffer();
            return await WebAssembly.instantiate(bytes, imports);
        } else {
            const instance = await WebAssembly.instantiate(module, imports);

            if (instance instanceof WebAssembly.Instance) {
                return { instance, module };
            } else {
                return instance;
            }
        }

        function expectedResponseType(type) {
            switch (type) {
                case 'basic': case 'cors': case 'default': return true;
            }
            return false;
        }
    }

    function initSync(module) {
        if (wasm !== undefined) return wasm;


        if (module !== undefined) {
            if (Object.getPrototypeOf(module) === Object.prototype) {
                ({module} = module)
            } else {
                console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
            }
        }

        const imports = __wbg_get_imports();
        if (!(module instanceof WebAssembly.Module)) {
            module = new WebAssembly.Module(module);
        }
        const instance = new WebAssembly.Instance(module, imports);
        return __wbg_finalize_init(instance, module);
    }

    async function __wbg_init(module_or_path) {
        if (wasm !== undefined) return wasm;


        if (module_or_path !== undefined) {
            if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
                ({module_or_path} = module_or_path)
            } else {
                console.warn('using deprecated parameters for the initialization function; pass a single object instead')
            }
        }

        if (module_or_path === undefined && script_src !== undefined) {
            module_or_path = script_src.replace(/\.js$/, "_bg.wasm");
        }
        const imports = __wbg_get_imports();

        if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
            module_or_path = fetch(module_or_path);
        }

        const { instance, module } = await __wbg_load(await module_or_path, imports);

        return __wbg_finalize_init(instance, module);
    }

    return Object.assign(__wbg_init, { initSync }, exports);
})({ __proto__: null });
