import Button from "../Button/Button";
import { Button_Style } from "../Button/Button.types";
import { useRef } from "react";
import { Upload } from "lucide-react";

type FileUploaderProps = {
  handleFile: any; // Function to handle the uploaded file
};
const FileUploader = ({ handleFile }: FileUploaderProps) => {
  // Create a reference to the hidden file input element
  const hiddenFileInput = useRef<HTMLInputElement>(null);

  // Programatically click the hidden file input element
  // when the Button component is clicked
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!hiddenFileInput.current) {
      return;
    }
    hiddenFileInput.current.click();
  };
  // Call a function (passed as a prop from the parent component)
  // to handle the user-selected file
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0) {
      return;
    }

    const fileUploaded = event.target.files[0];
    // Allow picking the same file again after fixing it.
    event.target.value = "";
    handleFile(fileUploaded);
  };
  return (
    <>
      <Button
        label="Import questions"
        style={Button_Style.OUTLINED}
        icon={<Upload size={16} />}
        onClick={handleClick}
      />

      <input
        type="file"
        accept=".csv,.xlsx"
        onChange={handleChange}
        ref={hiddenFileInput}
        style={{ display: "none" }} // Make the file input element invisible
      />
    </>
  );
};

export default FileUploader;
