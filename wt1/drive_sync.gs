// Dán mã này vào Google Apps Script (script.google.com) -> Triển khai (Deploy) dưới dạng Web App (Ai cũng có quyền truy cập: Bất kỳ ai / Anyone)
// Mỗi khi cô Hannah tải video mới (ví dụ "07 Line Graph.mp4") vào thư mục Drive, web /wt1/ sẽ tự động nhận diện và hiển thị!

const WT1_FOLDER_ID = '1dsZibzzY6_D_YWjCIotN_hWiYsx90MSf';

function doGet(e) {
  const folder = DriveApp.getFolderById(WT1_FOLDER_ID);
  const files = folder.getFiles();
  const list = [];
  while (files.hasNext()) {
    const f = files.next();
    const mime = f.getMimeType() || '';
    const name = f.getName() || '';
    if (mime.indexOf('video') >= 0 || /\.(mp4|mov|webm|mkv|m4v)$/i.test(name)) {
      const m = name.match(/^(\d{1,2})\b/);
      list.push({
        n: m ? parseInt(m[1], 10) : 0,
        id: f.getId(),
        name: name,
        updated: f.getLastUpdated().toISOString()
      });
    }
  }
  list.sort((a, b) => (a.n - b.n) || a.name.localeCompare(b.name));
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, folderId: WT1_FOLDER_ID, files: list }))
    .setMimeType(ContentService.MimeType.JSON);
}
