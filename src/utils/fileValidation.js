export const allowedTypes = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain"
];

export const validateFileType=(file)=>{
    return allowedTypes.includes(file.mimetype);
};