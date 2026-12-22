const fs = require('fs');
const path = require('path');

// Supprime un fichier dans /uploads s'il existe
const deleteFile = (filepath) => {
  if (!filepath) return;
  // filepath ressemble à "/uploads/12345-image.jpg"
  const filename = filepath.split('/').pop();
  const fullPath = path.join(__dirname, '..', 'uploads', filename);
  
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
};

module.exports = { deleteFile };
