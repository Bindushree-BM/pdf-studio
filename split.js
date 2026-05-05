// split.js

document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');
    const uploadSection = document.getElementById('upload-section');
    const splitOptionsContainer = document.getElementById('split-options-container');
    const removeFileBtn = document.getElementById('remove-file-btn');
    const splitBtn = document.getElementById('split-btn');
    
    const fileNameEl = document.getElementById('file-name');
    const fileMetaEl = document.getElementById('file-meta');
    const maxPageIndicator = document.getElementById('max-page-indicator');
    const pageRangeInput = document.getElementById('page-range-input');

    let currentFile = null;
    let currentPdfDoc = null;
    let totalPages = 0;

    // 1. Drag & Drop Event Listeners
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, () => dropzone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, () => dropzone.classList.remove('dragover'), false);
    });

    dropzone.addEventListener('drop', handleDrop, false);

    // 2. File Input Listener
    fileInput.addEventListener('change', function() {
        if (this.files.length > 0) {
            handleFile(this.files[0]);
        }
        this.value = ''; // Reset
    });

    function handleDrop(e) {
        let dt = e.dataTransfer;
        let files = dt.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    }

    // 3. Process Selected File
    async function handleFile(file) {
        if (file.type !== 'application/pdf') {
            showAlert('alerts-container', 'Please select a valid PDF file.', 'danger');
            return;
        }

        toggleLoading(true, 'Reading PDF...');

        try {
            const arrayBuffer = await file.arrayBuffer();
            const { PDFDocument } = PDFLib;
            
            // Load document to get page count
            currentPdfDoc = await PDFDocument.load(arrayBuffer);
            totalPages = currentPdfDoc.getPageCount();
            currentFile = file;

            // Update UI
            fileNameEl.textContent = file.name;
            fileMetaEl.textContent = `${formatBytes(file.size)} • ${totalPages} Pages`;
            maxPageIndicator.textContent = totalPages;
            pageRangeInput.value = ''; // Clear previous input
            
            uploadSection.classList.add('hidden');
            splitOptionsContainer.classList.remove('hidden');

            showAlert('alerts-container', '', 'success'); // Clear any previous alerts
        } catch (error) {
            console.error(error);
            showAlert('alerts-container', 'Failed to read PDF. It might be corrupted or encrypted.', 'danger');
        } finally {
            toggleLoading(false);
        }
    }

    // 4. Remove File
    removeFileBtn.addEventListener('click', () => {
        currentFile = null;
        currentPdfDoc = null;
        totalPages = 0;
        uploadSection.classList.remove('hidden');
        splitOptionsContainer.classList.add('hidden');
    });

    // 5. Parse Page Range Input
    function parsePageRange(input, maxPage) {
        if (!input.trim()) return [];

        const parts = input.split(',').map(p => p.trim());
        let pagesToExtract = new Set(); // Use Set to avoid duplicates

        for (let part of parts) {
            if (part.includes('-')) {
                const range = part.split('-');
                if (range.length !== 2) return null; // Invalid format
                
                const start = parseInt(range[0], 10);
                const end = parseInt(range[1], 10);

                if (isNaN(start) || isNaN(end) || start < 1 || end > maxPage || start > end) {
                    return null; // Invalid range
                }

                for (let i = start; i <= end; i++) {
                    pagesToExtract.add(i);
                }
            } else {
                const pageNum = parseInt(part, 10);
                if (isNaN(pageNum) || pageNum < 1 || pageNum > maxPage) {
                    return null; // Invalid page number
                }
                pagesToExtract.add(pageNum);
            }
        }

        return Array.from(pagesToExtract).sort((a, b) => a - b);
    }

    // 6. Split Logic
    splitBtn.addEventListener('click', async () => {
        if (!currentPdfDoc) return;

        const rangeStr = pageRangeInput.value;
        if (!rangeStr.trim()) {
            showAlert('alerts-container', 'Please enter a page range to extract.', 'warning');
            return;
        }

        const pagesToExtract = parsePageRange(rangeStr, totalPages);

        if (!pagesToExtract) {
            showAlert('alerts-container', `Invalid page range. Please use format like "1-3, 5" and ensure pages are between 1 and ${totalPages}.`, 'danger');
            return;
        }

        if (pagesToExtract.length === 0) return;

        const outputMode = document.querySelector('input[name="outputMode"]:checked').value;

        toggleLoading(true, 'Splitting PDF...');

        try {
            const { PDFDocument } = PDFLib;

            if (outputMode === 'single') {
                // Merge all selected pages into a single new PDF
                const newPdf = await PDFDocument.create();
                
                // Note: copyPages takes 0-indexed page numbers
                const zeroIndexedPages = pagesToExtract.map(p => p - 1);
                const copiedPages = await newPdf.copyPages(currentPdfDoc, zeroIndexedPages);
                
                copiedPages.forEach((page) => newPdf.addPage(page));

                const pdfBytes = await newPdf.save();
                downloadFile(pdfBytes, `Split_${currentFile.name}`, 'application/pdf');

            } else if (outputMode === 'zip') {
                // Generate a ZIP containing individual PDFs for each page
                const zip = new JSZip();

                for (const pageNum of pagesToExtract) {
                    const singleDoc = await PDFDocument.create();
                    const [copiedPage] = await singleDoc.copyPages(currentPdfDoc, [pageNum - 1]);
                    singleDoc.addPage(copiedPage);
                    const pdfBytes = await singleDoc.save();
                    
                    // Add to zip
                    zip.file(`Page_${pageNum}_${currentFile.name}`, pdfBytes);
                }

                const zipBlob = await zip.generateAsync({ type: 'blob' });
                const url = URL.createObjectURL(zipBlob);
                
                const a = document.createElement('a');
                a.href = url;
                a.download = `Extracted_Pages_${Date.now()}.zip`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            showAlert('alerts-container', 'PDF split successfully! Download starting...', 'success');

        } catch (error) {
            console.error(error);
            showAlert('alerts-container', 'An error occurred while splitting the PDF.', 'danger');
        } finally {
            toggleLoading(false);
        }
    });

    // Helper function to trigger download for a single file
    function downloadFile(bytes, filename, type) {
        const blob = new Blob([bytes], { type: type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
});
