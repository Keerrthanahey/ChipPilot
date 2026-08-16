import { useRef, useState } from "react";
import {
  UploadCloud,
  FileCode2,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Trash2,
  Info,
  Loader2,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

import { uploadRTL } from "../services/api";

function Upload() {

  const fileInputRef = useRef(null);

  const navigate = useNavigate();

  const [file, setFile] = useState(null);

  const [isDragging, setIsDragging] = useState(false);

  const [error, setError] = useState("");

  const [topModule, setTopModule] = useState("");

  const [isUploading, setIsUploading] = useState(false);


  /* =========================
     FILE VALIDATION
  ========================= */

  const validateFile = (selectedFile) => {

    if (!selectedFile) {
      return "No file selected.";
    }

    const fileName =
      selectedFile.name.toLowerCase();

    const validExtension =
      fileName.endsWith(".v") ||
      fileName.endsWith(".sv");

    if (!validExtension) {

      return "Invalid file type. Please upload a Verilog (.v) or SystemVerilog (.sv) file.";

    }

    const maxSize =
      10 * 1024 * 1024;

    if (selectedFile.size > maxSize) {

      return "File is too large. Maximum allowed size is 10 MB.";

    }

    return "";

  };


  /* =========================
     SELECT FILE
  ========================= */

  const handleFile = (selectedFile) => {

    const validationError =
      validateFile(selectedFile);

    if (validationError) {

      setError(validationError);

      setFile(null);

      return;

    }

    setError("");

    setFile(selectedFile);

  };


  /* =========================
     FILE INPUT
  ========================= */

  const handleFileInput = (event) => {

    const selectedFile =
      event.target.files?.[0];

    handleFile(selectedFile);

  };


  /* =========================
     DRAG EVENTS
  ========================= */

  const handleDragOver = (event) => {

    event.preventDefault();

    setIsDragging(true);

  };


  const handleDragLeave = (event) => {

    event.preventDefault();

    setIsDragging(false);

  };


  const handleDrop = (event) => {

    event.preventDefault();

    setIsDragging(false);

    const droppedFile =
      event.dataTransfer.files?.[0];

    handleFile(droppedFile);

  };


  /* =========================
     REMOVE FILE
  ========================= */

  const removeFile = () => {

    setFile(null);

    setError("");

    if (fileInputRef.current) {

      fileInputRef.current.value = "";

    }

  };


  /* =========================
     CONTINUE
  ========================= */

  const handleContinue = async () => {

    if (!file) {

      setError(
        "Please upload an RTL file before continuing."
      );

      return;

    }

    setIsUploading(true);

    setError("");

    try {

      const response = await uploadRTL(file);

      const detectedTop =
        response.top_module_detected || "";

      const finalTopModule =
        topModule.trim() || detectedTop;

      if (!finalTopModule) {

        setError(
          "Could not detect the top module automatically. Please enter the top module name."
        );

        setIsUploading(false);

        return;

      }

      sessionStorage.setItem(
        "chipPilotJobId",
        response.job_id
      );

      sessionStorage.setItem(
        "chipPilotTopModule",
        finalTopModule
      );

      sessionStorage.setItem(
        "chipPilotDetectedTopModule",
        detectedTop
      );

      sessionStorage.setItem(
        "chipPilotFileName",
        response.filename
      );

      navigate("/configuration");

    } catch (uploadError) {

      setError(
        uploadError.message || "Upload failed."
      );

    } finally {

      setIsUploading(false);

    }

  };


  return (

    <div className="app-container">

      <Sidebar />

      <Navbar />


      <main className="main-content">

        <div className="page-container upload-page">


          {/* =========================
             HEADER
          ========================= */}

          <div className="page-header">

            <div className="breadcrumb">

              <Link to="/">
                Dashboard
              </Link>

              <span>
                /
              </span>

              <strong>
                Upload RTL
              </strong>

            </div>


            <h1 className="page-title">
              Upload RTL Design
            </h1>

            <p className="page-subtitle">

              Upload your Verilog or SystemVerilog
              source code to begin RTL design
              space exploration.

            </p>

          </div>


          {/* =========================
             MAIN GRID
          ========================= */}

          <div className="upload-grid">


            {/* LEFT SIDE */}

            <div>


              {/* DROP ZONE */}

              <div
                className={
                  isDragging
                    ? "upload-dropzone dragging"
                    : "upload-dropzone"
                }

                onDragOver={handleDragOver}

                onDragLeave={handleDragLeave}

                onDrop={handleDrop}

                onClick={() =>
                  fileInputRef.current?.click()
                }
              >

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".v,.sv"
                  hidden
                  onChange={handleFileInput}
                />


                <div className="upload-icon">

                  <UploadCloud size={34} />

                </div>


                <h2>
                  Drop your RTL file here
                </h2>


                <p>
                  or click to browse your computer
                </p>


                <span className="upload-supported">

                  Supported formats:
                  <strong>
                    .v
                  </strong>
                  and
                  <strong>
                    .sv
                  </strong>

                  &nbsp; • &nbsp;

                  Maximum size:
                  <strong>
                    10 MB
                  </strong>

                </span>

              </div>


              {/* ERROR */}

              {error && (

                <div className="upload-error">

                  <XCircle size={18} />

                  <span>
                    {error}
                  </span>

                </div>

              )}


              {/* SELECTED FILE */}

              {file && (

                <div className="selected-file-card">

                  <div className="selected-file-left">

                    <div className="file-icon">

                      <FileCode2 size={22} />

                    </div>


                    <div>

                      <strong>
                        {file.name}
                      </strong>

                      <span>

                        {(file.size / 1024).toFixed(1)}
                        {" "}KB

                      </span>

                    </div>

                  </div>


                  <div className="selected-file-right">

                    <div className="file-valid">

                      <CheckCircle2 size={16} />

                      Valid RTL

                    </div>


                    <button
                      type="button"
                      className="icon-danger-button"
                      title="Remove file"
                      onClick={(event) => {

                        event.stopPropagation();

                        removeFile();

                      }}
                    >

                      <Trash2 size={17} />

                    </button>

                  </div>

                </div>

              )}


              {/* TOP MODULE */}

              <div className="form-card">

                <div className="form-label-row">

                  <label htmlFor="topModule">
                    Top Module
                  </label>

                  <span>
                    Required
                  </span>

                </div>


                <p className="field-description">

                  Enter the name of the Verilog/SystemVerilog
                  top-level module that should be optimized.

                </p>


                <input
                  id="topModule"
                  type="text"
                  value={topModule}
                  onChange={(event) =>
                    setTopModule(event.target.value)
                  }
                  placeholder="e.g. alu_top"
                  className="text-input"
                />


                <div className="input-hint">

                  <Info size={14} />

                  The top module should match the module
                  declaration in your RTL source.

                </div>

              </div>


              {/* BUTTONS */}

              <div className="page-actions">

                <Link
                  to="/"
                  className="secondary-button"
                >

                  <ArrowLeft size={16} />

                  Back

                </Link>


                <button
                  type="button"
                  className="primary-button"
                  onClick={handleContinue}
                  disabled={isUploading}
                >

                  {isUploading ? (
                    <>
                      <Loader2 size={16} className="spin-icon" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight size={16} />
                    </>
                  )}

                </button>

              </div>

            </div>


            {/* RIGHT SIDE */}

            <div>


              {/* INFORMATION CARD */}

              <div className="card upload-info-card">

                <div className="section-header">

                  <div>

                    <h2>
                      Before you continue
                    </h2>

                    <p>
                      RTL requirements
                    </p>

                  </div>

                </div>


                <div className="requirement-list">


                  <div className="requirement-item">

                    <CheckCircle2 size={17} />

                    <div>

                      <strong>
                        Verilog / SystemVerilog
                      </strong>

                      <span>
                        Upload .v or .sv source files.
                      </span>

                    </div>

                  </div>


                  <div className="requirement-item">

                    <CheckCircle2 size={17} />

                    <div>

                      <strong>
                        Synthesizable RTL
                      </strong>

                      <span>
                        The design should be suitable
                        for synthesis.
                      </span>

                    </div>

                  </div>


                  <div className="requirement-item">

                    <CheckCircle2 size={17} />

                    <div>

                      <strong>
                        Valid Top Module
                      </strong>

                      <span>
                        Provide the correct top-level
                        module name.
                      </span>

                    </div>

                  </div>


                  <div className="requirement-item">

                    <CheckCircle2 size={17} />

                    <div>

                      <strong>
                        Functional Equivalence
                      </strong>

                      <span>
                        Generated candidates will later
                        be functionally validated.
                      </span>

                    </div>

                  </div>

                </div>

              </div>


              {/* PIPELINE CARD */}

              <div className="card mini-pipeline-card">

                <span className="mini-label">
                  WHAT HAPPENS NEXT
                </span>


                <div className="mini-pipeline">

                  <div className="mini-step active-step">

                    <span>
                      01
                    </span>

                    <strong>
                      Upload
                    </strong>

                  </div>


                  <div className="mini-line"></div>


                  <div className="mini-step">

                    <span>
                      02
                    </span>

                    <strong>
                      Configure
                    </strong>

                  </div>


                  <div className="mini-line"></div>


                  <div className="mini-step">

                    <span>
                      03
                    </span>

                    <strong>
                      DSE
                    </strong>

                  </div>


                  <div className="mini-line"></div>


                  <div className="mini-step">

                    <span>
                      04
                    </span>

                    <strong>
                      OpenROAD
                    </strong>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>

      </main>

    </div>

  );
}

export default Upload;