/**
 * Xếp thứ tự ghi trao đổi trong cùng tiến trình Node.js, kể cả khi Next.js nạp
 * lại mô-đun. Transaction và cập nhật có điều kiện vẫn bảo vệ dữ liệu ở DB.
 * Đây không phải khóa phân tán giữa nhiều máy chủ.
 */
const exchangeQueue = globalThis as typeof globalThis & {
  eladeExchangeWriteTail?: Promise<void>;
};

export function runExchangeWrite<T>(write: () => Promise<T>): Promise<T> {
  const result = (exchangeQueue.eladeExchangeWriteTail ?? Promise.resolve()).then(write);
  // Một yêu cầu lỗi không được chặn các yêu cầu tiếp theo.
  exchangeQueue.eladeExchangeWriteTail = result.then(() => undefined, () => undefined);
  return result;
}
