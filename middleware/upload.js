const multer = require("multer");
const path = require("path");
const fs = require("fs");

const upload = (folder) => {

    const storage = multer.diskStorage({

        destination: (req, file, cb) => {

            const uploadPath = path.join(
                process.cwd(),
                "public",
                "upload",
                folder
            );

            console.log("UPLOAD PATH:", uploadPath);

            if (!fs.existsSync(uploadPath)) {
                fs.mkdirSync(uploadPath, {
                    recursive: true
                });
            }

            cb(null, uploadPath);
        },

        filename: (req, file, cb) => {

            const fileName =
                Date.now() + "-" + file.originalname;

            cb(null, fileName);
        }
    });

    return multer({
        storage: storage
    });
};

module.exports = upload;