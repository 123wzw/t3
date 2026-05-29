use wasm_bindgen::prelude::*;
use web_sys::console;
use std::cell::RefCell;

const MAGIC_HEADER: [u8; 4] = [0x53, 0x54, 0x45, 0x47];
const HEADER_SIZE: usize = 8;
const WASM_PAGE_SIZE: usize = 65536;
const SSIM_C1: f64 = (0.01 * 255.0) * (0.01 * 255.0);
const SSIM_C2: f64 = (0.03 * 255.0) * (0.03 * 255.0);

thread_local! {
    static PIXEL_BUFFER: RefCell<Vec<u8>> = RefCell::new(Vec::new());
    static ORIGINAL_BUFFER: RefCell<Vec<u8>> = RefCell::new(Vec::new());
}

fn ensure_wasm_memory(required_bytes: usize) {
    let current_pages = core::arch::wasm32::memory_size(0);
    let current_bytes = current_pages * WASM_PAGE_SIZE;
    let overhead = (required_bytes / 4).max(16 * 1024 * 1024);
    let required_with_overhead = required_bytes + overhead;
    if required_with_overhead > current_bytes {
        let additional_pages =
            (required_with_overhead - current_bytes + WASM_PAGE_SIZE - 1) / WASM_PAGE_SIZE;
        let result = core::arch::wasm32::memory_grow(0, additional_pages);
        if result == usize::MAX {
            console::error_1(&JsValue::from_str(&format!(
                "Failed to grow WASM memory by {} pages (requested {} bytes)",
                additional_pages, required_with_overhead
            )));
        } else {
            console::log_1(&JsValue::from_str(&format!(
                "Grew WASM memory by {} pages (now {} pages, {}MB)",
                additional_pages,
                core::arch::wasm32::memory_size(0),
                core::arch::wasm32::memory_size(0) * WASM_PAGE_SIZE / (1024 * 1024)
            )));
        }
    }
}

#[wasm_bindgen]
pub struct SteganoResult {
    success: bool,
    message: String,
}

#[wasm_bindgen]
impl SteganoResult {
    pub fn success(&self) -> bool {
        self.success
    }
    pub fn message(&self) -> String {
        self.message.clone()
    }
}

#[wasm_bindgen(start)]
pub fn init() {
    ensure_wasm_memory(16 * 1024 * 1024);
    console::log_1(&JsValue::from_str(&format!(
        "LSB Stegano WASM initialized. Memory: {} pages ({}MB)",
        core::arch::wasm32::memory_size(0),
        core::arch::wasm32::memory_size(0) * WASM_PAGE_SIZE / (1024 * 1024)
    )));
}

#[wasm_bindgen]
pub fn alloc_pixel_buffer(size: usize) -> u32 {
    ensure_wasm_memory(size);
    PIXEL_BUFFER.with(|buf| {
        let mut buf = buf.borrow_mut();
        let old_cap = buf.capacity();
        let old_len = buf.len();
        if old_cap < size {
            let new_cap = size.max(old_cap * 2);
            buf.reserve(new_cap - old_len);
        }
        buf.resize(size, 0);
        buf.as_mut_ptr() as u32
    })
}

#[wasm_bindgen]
pub fn get_pixel_buffer_ptr() -> u32 {
    PIXEL_BUFFER.with(|buf| {
        let buf = buf.borrow();
        buf.as_ptr() as u32
    })
}

#[wasm_bindgen]
pub fn alloc_original_buffer(size: usize) -> u32 {
    ensure_wasm_memory(size);
    ORIGINAL_BUFFER.with(|buf| {
        let mut buf = buf.borrow_mut();
        let old_cap = buf.capacity();
        let old_len = buf.len();
        if old_cap < size {
            let new_cap = size.max(old_cap * 2);
            buf.reserve(new_cap - old_len);
        }
        buf.resize(size, 0);
        buf.as_mut_ptr() as u32
    })
}

#[wasm_bindgen]
pub fn get_original_buffer_ptr() -> u32 {
    ORIGINAL_BUFFER.with(|buf| {
        let buf = buf.borrow();
        buf.as_ptr() as u32
    })
}

#[wasm_bindgen]
pub fn hide_text_in_buffer(len: usize, text: &str) -> SteganoResult {
    PIXEL_BUFFER.with(|buf| {
        let mut buf = buf.borrow_mut();
        if buf.len() < len {
            return SteganoResult {
                success: false,
                message: format!(
                    "Buffer too small: {} < {}",
                    buf.len(),
                    len
                ),
            };
        }
        let pixels = &mut buf[..len];
        let text_bytes = text.as_bytes();
        let total_size = text_bytes.len();
        let max_size = (pixels.len() / 4).saturating_sub(HEADER_SIZE) * 4;

        if total_size > max_size {
            return SteganoResult {
                success: false,
                message: format!(
                    "Text too large. Max: {} bytes, Got: {} bytes",
                    max_size, total_size
                ),
            };
        }

        let size_bytes = (total_size as u32).to_le_bytes();
        let mut header = [0u8; 8];
        header[0..4].copy_from_slice(&MAGIC_HEADER);
        header[4..8].copy_from_slice(&size_bytes);

        let mut byte_idx = 0usize;
        let mut bit_idx = 0usize;

        for i in 0..(pixels.len() / 4) {
            let alpha_pos = i * 4 + 3;
            if byte_idx >= HEADER_SIZE + total_size {
                break;
            }

            let data_byte = if byte_idx < HEADER_SIZE {
                header[byte_idx]
            } else {
                text_bytes[byte_idx - HEADER_SIZE]
            };

            let bit = (data_byte >> bit_idx) & 1;
            pixels[alpha_pos] = (pixels[alpha_pos] & 0xFE) | bit;

            bit_idx += 1;
            if bit_idx >= 8 {
                bit_idx = 0;
                byte_idx += 1;
            }
        }

        console::log_1(&JsValue::from_str(&format!(
            "Hidden {} bytes successfully (image pixels: {} bytes)",
            total_size,
            len
        )));

        SteganoResult {
            success: true,
            message: format!("Successfully hidden {} bytes", total_size),
        }
    })
}

#[wasm_bindgen]
pub fn extract_text_from_buffer(len: usize) -> String {
    PIXEL_BUFFER.with(|buf| {
        let buf = buf.borrow();
        if buf.len() < len {
            return String::from("ERROR: Buffer too small");
        }
        let pixels = &buf[..len];

        let mut header = [0u8; 8];
        let mut byte_idx = 0usize;
        let mut bit_idx = 0usize;

        for i in 0..(pixels.len() / 4) {
            let alpha_pos = i * 4 + 3;
            if byte_idx >= HEADER_SIZE {
                break;
            }

            let bit = pixels[alpha_pos] & 1;
            header[byte_idx] |= bit << bit_idx;

            bit_idx += 1;
            if bit_idx >= 8 {
                bit_idx = 0;
                byte_idx += 1;
            }
        }

        if &header[0..4] != &MAGIC_HEADER {
            return String::from("ERROR: No hidden message found");
        }

        let text_size =
            u32::from_le_bytes([header[4], header[5], header[6], header[7]]) as usize;
        let mut result = Vec::with_capacity(text_size);
        result.resize(text_size, 0u8);

        let skip_header_bits = HEADER_SIZE * 8;
        let mut current_bit = 0usize;

        for i in 0..(pixels.len() / 4) {
            let alpha_pos = i * 4 + 3;
            if current_bit < skip_header_bits {
                current_bit += 1;
                continue;
            }

            let result_byte_idx = (current_bit - skip_header_bits) / 8;
            let result_bit_idx = (current_bit - skip_header_bits) % 8;

            if result_byte_idx >= text_size {
                break;
            }

            let bit = pixels[alpha_pos] & 1;
            result[result_byte_idx] |= bit << result_bit_idx;

            current_bit += 1;
        }

        String::from_utf8(result).unwrap_or_else(|_| String::from("ERROR: Invalid UTF-8 data"))
    })
}

#[wasm_bindgen]
pub fn get_capacity_for_size(len: usize) -> u32 {
    ((len / 4).saturating_sub(HEADER_SIZE) * 4) as u32
}

#[wasm_bindgen]
pub fn has_hidden_in_buffer(len: usize) -> bool {
    PIXEL_BUFFER.with(|buf| {
        let buf = buf.borrow();
        if buf.len() < len || len < 32 {
            return false;
        }
        let pixels = &buf[..len];

        let mut header = [0u8; 4];
        let mut byte_idx = 0usize;
        let mut bit_idx = 0usize;

        for i in 0..32 {
            let alpha_pos = i * 4 + 3;
            if alpha_pos >= pixels.len() {
                break;
            }

            let bit = pixels[alpha_pos] & 1;
            header[byte_idx] |= bit << bit_idx;

            bit_idx += 1;
            if bit_idx >= 8 {
                bit_idx = 0;
                byte_idx += 1;
                if byte_idx >= 4 {
                    break;
                }
            }
        }

        &header == &MAGIC_HEADER
    })
}

#[wasm_bindgen]
pub struct QualityMetrics {
    ssim: f64,
    psnr: f64,
    mean_squared_error: f64,
}

#[wasm_bindgen]
impl QualityMetrics {
    pub fn ssim(&self) -> f64 {
        self.ssim
    }
    pub fn psnr(&self) -> f64 {
        self.psnr
    }
    pub fn mean_squared_error(&self) -> f64 {
        self.mean_squared_error
    }
}

#[wasm_bindgen]
pub fn compute_quality_metrics(len: usize) -> QualityMetrics {
    let (ssim, mse) = ORIGINAL_BUFFER.with(|orig_buf| {
        PIXEL_BUFFER.with(|stego_buf| {
            let orig = orig_buf.borrow();
            let stego = stego_buf.borrow();
            
            let n = (len / 4) as f64;
            let pixel_count = (len / 4) as usize;

            let mut sum_x: f64 = 0.0;
            let mut sum_y: f64 = 0.0;
            let mut sum_x2: f64 = 0.0;
            let mut sum_y2: f64 = 0.0;
            let mut sum_xy: f64 = 0.0;
            let mut sum_sq_err: f64 = 0.0;

            let mut i = 0;
            while i < pixel_count {
                let base = i * 4;
                
                for c in 0..3 {
                    let x = orig[base + c] as f64;
                    let y = stego[base + c] as f64;
                    
                    sum_x += x;
                    sum_y += y;
                    sum_x2 += x * x;
                    sum_y2 += y * y;
                    sum_xy += x * y;
                    
                    let diff = x - y;
                    sum_sq_err += diff * diff;
                }
                
                i += 1;
            }

            let channel_count = 3.0;
            let total_samples = n * channel_count;
            
            let mean_x = sum_x / total_samples;
            let mean_y = sum_y / total_samples;
            
            let var_x = (sum_x2 / total_samples) - mean_x * mean_x;
            let var_y = (sum_y2 / total_samples) - mean_y * mean_y;
            let cov_xy = (sum_xy / total_samples) - mean_x * mean_y;
            
            let ssim_num = (2.0 * mean_x * mean_y + SSIM_C1) * (2.0 * cov_xy + SSIM_C2);
            let ssim_den = (mean_x * mean_x + mean_y * mean_y + SSIM_C1) * (var_x + var_y + SSIM_C2);
            let ssim = ssim_num / ssim_den;
            
            let mse = sum_sq_err / total_samples;
            
            (ssim, mse)
        })
    });

    let psnr = if mse > 0.0 {
        10.0 * (255.0 * 255.0 / mse).log10()
    } else {
        99.99
    };

    console::log_1(&JsValue::from_str(&format!(
        "Quality metrics: SSIM={:.4}, PSNR={:.2}dB, MSE={:.4}",
        ssim, psnr, mse
    )));

    QualityMetrics {
        ssim,
        psnr,
        mean_squared_error: mse,
    }
}
