// merge.js

document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');
    const fileListContainer = document.getElementById('file-list-container');
    const fileListEl = document.getElementById('file-list');
    const fileCountEl = document.getElementById('file-count');
    const clearAllBtn = document.getElementById('clear-all-btn');
    const mergeBtn = document.getElementById('merge-btn');

    let selectedFiles = []; // Array to store file objects with a unique ID

    // 1. Initialize SortableJS
    let sortable = new Sortable(fileListEl, {
        animation: 150,
        handle: '.handle',
        ghostClass: 'sortable-ghost',
        onEnd: function () {
            // Reorder the selectedFiles array based on the new DOM order
            reorderFilesFromDOM();
        }
    });

    // 2. Drag & Drop Event Listeners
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

    // 3. File Input Listener
    fileInput.addEventListener('change', function() {
        handleFiles(this.files);
        this.value = ''; // Reset to allow selecting the same file again
    });

    // 4. Handle Drop
    function handleDrop(e) {
        let dt = e.dataTransfer;
        let files = dt.files;
        handleFiles(files);
    }

    // 5. Process Selected Files
    function handleFiles(files) {
        const validFiles = Array.from(files).filter(file => file.type === 'application/pdf');
        
        if (validFiles.length !== files.length) {
            showAlert('alerts-container', 'Some files were ignored because they are not PDFs.', 'warning');
        }

        if (validFiles.length > 0) {
            validFiles.forEach(file => {
                selectedFiles.push({
                    id: 'file-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                    file: file
                });
            });
            renderFileList();
        }
    }

    // 6. Render File List
    function renderFileList() {
        if (selectedFiles.length === 0) {
            fileListContainer.classList.add('hidden');
            return;
        }

        fileListContainer.classList.remove('hidden');
        fileCountEl.textContent = selectedFiles.length;
        fileListEl.innerHTML = '';

        selectedFiles.forEach((item) => {
            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-center rounded mb-2 shadow-sm border';
            li.setAttribute('data-id', item.id);
            
            li.innerHTML = `
                <div class="d-flex align-items-center overflow-hidden">
                    <i class="fa-solid fa-grip-vertical text-muted handle me-3 fs-5 p-2"></i>
                    <i class="fa-solid fa-file-pdf text-danger me-3 fs-4"></i>
                    <div class="text-truncate">
                        <span class="fw-medium d-block text-truncate" title="${item.file.name}">${item.file.name}</span>
                        <small class="text-muted">${formatBytes(item.file.size)}</small>
                    </div>
                </div>
                <button class="btn btn-outline-danger btn-sm rounded-circle ms-2 remove-btn" title="Remove" data-id="${item.id}">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            `;
            fileListEl.appendChild(li);
        });

        // Add remove listeners
        document.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const idToRemove = this.getAttribute('data-id');
                selectedFiles = selectedFiles.filter(item => item.id !== idToRemove);
                renderFileList();
            });
        });
    }

    // 7. Update internal array after drag & drop
    function reorderFilesFromDOM() {
        const listItems = Array.from(fileListEl.children);
        const newOrderIds = listItems.map(li => li.getAttribute('data-id'));
        
        // Rebuild selectedFiles in the new order
        const reordered = [];
        newOrderIds.forEach(id => {
            const found = selectedFiles.find(item => item.id === id);
            if (found) reordered.push(found);
        });
        selectedFiles = reordered;
    }

    // 8. Clear All
    clearAllBtn.addEventListener('click', () => {
        selectedFiles = [];
        renderFileList();
    });

    // 9. Merge Logic (using pdf-lib)
    mergeBtn.addEventListener('click', async () => {
        if (selectedFiles.length < 2) {
            showAlert('alerts-container', 'Please select at least 2 PDF files to merge.', 'warning');
            return;
        }

        toggleLoading(true, 'Merging PDFs...');
        
        try {
            const { PDFDocument } = PDFLib;
            const mergedPdf = await PDFDocument.create();

            for (const item of selectedFiles) {
                // Read file as ArrayBuffer
                const arrayBuffer = await item.file.arrayBuffer();
                // Load the PDF
                const pdf = await PDFDocument.load(arrayBuffer);
                // Copy all pages
                const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                // Add to new document
                copiedPages.forEach((page) => mergedPdf.addPage(page));
            }

            // Serialize the PDFDocument to bytes
            const mergedPdfBytes = await mergedPdf.save();
            
            // Trigger download
            const blob = new Blob([mergedPdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `Merged_PDF_${Date.now()}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            showAlert('alerts-container', 'PDFs merged successfully! Download starting...', 'success');
            
        } catch (error) {
            console.error(error);
            showAlert('alerts-container', 'An error occurred while merging the PDFs. Make sure the files are not encrypted or corrupted.', 'danger');
        } finally {
            toggleLoading(false);
        }
    });
});
