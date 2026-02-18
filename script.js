// Form state management
let formFields = [];
let selectedFieldId = null;
let fieldIdCounter = 0;

// DOM elements
const formCanvas = document.getElementById('formCanvas');
const propertiesPanel = document.getElementById('propertiesPanel');
const exportBtn = document.getElementById('exportBtn');
const exportModal = document.getElementById('exportModal');
const jsonOutput = document.getElementById('jsonOutput');
const copyBtn = document.getElementById('copyBtn');
const closeModal = document.querySelector('.close');

// Field templates
const fieldTemplates = {
    text: { type: 'text', label: 'Text Input', placeholder: 'Enter text', required: false },
    email: { type: 'email', label: 'Email', placeholder: 'Enter email', required: false },
    number: { type: 'number', label: 'Number', placeholder: 'Enter number', required: false },
    password: { type: 'password', label: 'Password', placeholder: 'Enter password', required: false },
    textarea: { type: 'textarea', label: 'Textarea', placeholder: 'Enter text', required: false },
    checkbox: { type: 'checkbox', label: 'Checkbox', required: false },
    radio: { type: 'radio', label: 'Radio Button', required: false },
    select: { type: 'select', label: 'Dropdown', options: 'Option 1,Option 2,Option 3', required: false },
    date: { type: 'date', label: 'Date Picker', required: false },
    submit: { type: 'submit', label: 'Submit' }
};

// Initialize drag and drop for toolbox items
document.querySelectorAll('.field-item').forEach(item => {
    item.addEventListener('dragstart', handleToolboxDragStart);
});

// Canvas drag and drop events
formCanvas.addEventListener('dragover', handleCanvasDragOver);
formCanvas.addEventListener('drop', handleCanvasDrop);
formCanvas.addEventListener('dragleave', handleCanvasDragLeave);

// Export functionality
exportBtn.addEventListener('click', exportFormJSON);
copyBtn.addEventListener('click', copyToClipboard);
closeModal.addEventListener('click', () => exportModal.classList.remove('show'));
window.addEventListener('click', (e) => {
    if (e.target === exportModal) exportModal.classList.remove('show');
});

// Toolbox drag start
function handleToolboxDragStart(e) {
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('fieldType', e.currentTarget.dataset.type);
}

// Canvas drag over
function handleCanvasDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    formCanvas.classList.add('drag-over');
}

// Canvas drag leave
function handleCanvasDragLeave(e) {
    if (e.target === formCanvas) {
        formCanvas.classList.remove('drag-over');
    }
}

// Canvas drop
function handleCanvasDrop(e) {
    e.preventDefault();
    formCanvas.classList.remove('drag-over');
    
    const fieldType = e.dataTransfer.getData('fieldType');
    const fieldId = e.dataTransfer.getData('fieldId');
    
    if (fieldType) {
        addField(fieldType);
    } else if (fieldId) {
        reorderField(fieldId, e);
    }
}

// Add new field
function addField(type) {
    const field = {
        id: `field-${fieldIdCounter++}`,
        ...fieldTemplates[type]
    };
    
    formFields.push(field);
    renderCanvas();
}

// Render form canvas
function renderCanvas() {
    if (formFields.length === 0) {
        formCanvas.innerHTML = '<p class="empty-message">Drag and drop fields here to build your form</p>';
        return;
    }
    
    formCanvas.innerHTML = '';
    
    formFields.forEach((field, index) => {
        const fieldElement = createFieldElement(field, index);
        formCanvas.appendChild(fieldElement);
    });
}

// Create field element
function createFieldElement(field, index) {
    const div = document.createElement('div');
    div.className = 'form-field';
    div.draggable = true;
    div.dataset.fieldId = field.id;
    
    if (selectedFieldId === field.id) {
        div.classList.add('selected');
    }
    
    div.innerHTML = `
        <div class="field-header">
            <span class="field-type">${field.type}</span>
            <div class="field-actions">
                <button class="btn-icon" onclick="deleteField('${field.id}')" title="Delete">🗑️</button>
            </div>
        </div>
        <div class="field-content">
            ${renderFieldPreview(field)}
        </div>
    `;
    
    div.addEventListener('click', () => selectField(field.id));
    div.addEventListener('dragstart', handleFieldDragStart);
    div.addEventListener('dragover', handleFieldDragOver);
    div.addEventListener('drop', handleFieldDrop);
    
    return div;
}

// Render field preview
function renderFieldPreview(field) {
    const requiredAttr = field.required ? 'required' : '';
    
    switch (field.type) {
        case 'textarea':
            return `
                <label>${field.label}${field.required ? ' *' : ''}</label>
                <textarea placeholder="${field.placeholder}" ${requiredAttr} disabled></textarea>
            `;
        case 'checkbox':
            return `
                <div class="checkbox-group">
                    <input type="checkbox" ${requiredAttr} disabled>
                    <label>${field.label}${field.required ? ' *' : ''}</label>
                </div>
            `;
        case 'radio':
            return `
                <div class="radio-group">
                    <input type="radio" ${requiredAttr} disabled>
                    <label>${field.label}${field.required ? ' *' : ''}</label>
                </div>
            `;
        case 'select':
            const options = field.options ? field.options.split(',') : [];
            return `
                <label>${field.label}${field.required ? ' *' : ''}</label>
                <select ${requiredAttr} disabled>
                    <option value="">Select an option</option>
                    ${options.map(opt => `<option value="${opt.trim()}">${opt.trim()}</option>`).join('')}
                </select>
            `;
        case 'submit':
            return `<button type="submit">${field.label}</button>`;
        default:
            return `
                <label>${field.label}${field.required ? ' *' : ''}</label>
                <input type="${field.type}" placeholder="${field.placeholder || ''}" ${requiredAttr} disabled>
            `;
    }
}

// Field drag handlers
function handleFieldDragStart(e) {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('fieldId', e.currentTarget.dataset.fieldId);
    e.currentTarget.classList.add('dragging');
}

function handleFieldDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
}

function handleFieldDrop(e) {
    e.preventDefault();
    e.stopPropagation();
}

// Reorder fields
function reorderField(fieldId, e) {
    const draggedField = formFields.find(f => f.id === fieldId);
    if (!draggedField) return;
    
    const draggedIndex = formFields.indexOf(draggedField);
    const targetElement = e.target.closest('.form-field');
    
    if (targetElement) {
        const targetId = targetElement.dataset.fieldId;
        const targetIndex = formFields.findIndex(f => f.id === targetId);
        
        if (draggedIndex !== targetIndex) {
            formFields.splice(draggedIndex, 1);
            formFields.splice(targetIndex, 0, draggedField);
            renderCanvas();
        }
    }
    
    document.querySelectorAll('.form-field').forEach(el => el.classList.remove('dragging'));
}

// Select field
function selectField(fieldId) {
    selectedFieldId = fieldId;
    renderCanvas();
    renderProperties();
}

// Render properties panel
function renderProperties() {
    const field = formFields.find(f => f.id === selectedFieldId);
    
    if (!field) {
        propertiesPanel.innerHTML = '<p class="empty-message">Select a field to edit its properties</p>';
        return;
    }
    
    let html = `
        <div class="property-group">
            <label>Label</label>
            <input type="text" id="propLabel" value="${field.label}" onchange="updateFieldProperty('label', this.value)">
        </div>
    `;
    
    if (['text', 'email', 'number', 'password', 'textarea'].includes(field.type)) {
        html += `
            <div class="property-group">
                <label>Placeholder</label>
                <input type="text" id="propPlaceholder" value="${field.placeholder || ''}" onchange="updateFieldProperty('placeholder', this.value)">
            </div>
        `;
    }
    
    if (field.type === 'select') {
        html += `
            <div class="property-group">
                <label>Options (comma-separated)</label>
                <textarea id="propOptions" onchange="updateFieldProperty('options', this.value)">${field.options || ''}</textarea>
            </div>
        `;
    }
    
    if (field.type !== 'submit') {
        html += `
            <div class="property-group">
                <label class="checkbox-label">
                    <input type="checkbox" id="propRequired" ${field.required ? 'checked' : ''} onchange="updateFieldProperty('required', this.checked)">
                    Required Field
                </label>
            </div>
        `;
    }
    
    html += `
        <button class="btn-delete" onclick="deleteField('${field.id}')">Delete Field</button>
    `;
    
    propertiesPanel.innerHTML = html;
}

// Update field property
function updateFieldProperty(property, value) {
    const field = formFields.find(f => f.id === selectedFieldId);
    if (field) {
        field[property] = value;
        renderCanvas();
    }
}

// Delete field
function deleteField(fieldId) {
    formFields = formFields.filter(f => f.id !== fieldId);
    if (selectedFieldId === fieldId) {
        selectedFieldId = null;
    }
    renderCanvas();
    renderProperties();
}

// Export form as JSON
function exportFormJSON() {
    const formStructure = {
        title: 'Custom Form',
        fields: formFields.map(field => {
            const { id, ...fieldData } = field;
            return fieldData;
        })
    };
    
    jsonOutput.value = JSON.stringify(formStructure, null, 2);
    exportModal.classList.add('show');
}

// Copy to clipboard
function copyToClipboard() {
    jsonOutput.select();
    document.execCommand('copy');
    copyBtn.textContent = 'Copied!';
    setTimeout(() => {
        copyBtn.textContent = 'Copy to Clipboard';
    }, 2000);
}

// Initialize
renderCanvas();
