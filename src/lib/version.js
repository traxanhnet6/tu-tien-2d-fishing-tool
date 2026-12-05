// Phien ban hien tai cua app. Phai khop version trong app.json + package.json.
export const APP_VERSION = '1.3.7';

// Tệp khai báo bản mới nhất, đặt ở gốc nhánh kinh-dich-ios của repo GitHub.
// App tải tệp này khi mở để biết có bản mới hay không (kèm ?t= chống đệm).
export const UPDATE_MANIFEST_URL =
  'https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/kinh-dich-ios/kinhdich-app-version.json';

// Trang danh sách các bản phát hành (dự phòng khi tệp khai báo thiếu link tải).
export const RELEASES_URL =
  'https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases';
