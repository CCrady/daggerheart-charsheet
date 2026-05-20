// script.js

class EditableComponent extends HTMLElement {
    #hasBeenConnected = false;
    connectedCallback() {
        if (this.#hasBeenConnected) return;
        this.#hasBeenConnected = true;

        this.setAttribute('tabindex', '0');
        const shadow = this.attachShadow({ mode: 'closed' });

        // Follow the prototype chain up from the subclass and attach any stylesheets we encounter
        // along the way. This way each subclass can define its own set of styles.
        let prototype = this;
        do {
            prototype = Object.getPrototypeOf(prototype);
            if (Object.hasOwn(prototype, 'stylesheet')) {
                shadow.adoptedStyleSheets.push(prototype.stylesheet);
            }
        } while (prototype !== EditableComponent.prototype);

        const editingRegion = document.createElement('div');
        editingRegion.id = 'editing-region';
        const displayRegion = document.createElement('div');
        displayRegion.id = 'display-region';
        shadow.append(editingRegion, displayRegion);

        // populate editingRegion and displayRegion
        // subclasses override these methods to define their functionality
        this.setup(editingRegion, displayRegion);
        this.update();
        // update displayRegion whenever focus leaves this component
        // this will also trigger whenever focus moves between subelements of this component
        this.addEventListener('focusout', this.update);
    }

    // EditableComponent subclasses may have a number of configurable values that need defaults, and
    // that we would like to be able to control via attributes in HTML. But it would take a lot of
    // boilerplate to track each one individually. Instead, we can make sure that the attribute
    // names match their corresponding property names exactly, and then automatically keep those
    // properties updated when their attributes are set. Subclasses declare default values by
    // setting the values of the properties on construction.
    //
    // Whenever an attribute is changed, it may affect how the EditableComponent should look or act.
    // In order to keep it up-to-date with the new value, we call its .update() method.
    attributeChangedCallback(name, oldValue, newValue) {
        if (Object.hasOwn(this, name)) {
            if (typeof this[name] === 'number') {
                newValue = parseFloat(newValue);
            }
            this[name] = newValue;
        }

        if (this.#hasBeenConnected) {
            this.update();
        }
    }
}
EditableComponent.prototype.stylesheet = new CSSStyleSheet();
EditableComponent.prototype.stylesheet.replace(`
    :host(:not(:focus-within)) #editing-region {
        display: none;
    }
    
    :host(:focus-within) #display-region {
        display: none;
    }
`);

class EditableTextbox extends EditableComponent {
    static observedAttributes = ['placeholder_text'];
    placeholder_text = "Lorem ipsum dolor sit amet";

    #textarea;
    #textdisplay;
    
    setup(editingRegion, displayRegion) {
        this.#textarea = document.createElement('textarea');
        editingRegion.appendChild(this.#textarea);

        this.#textdisplay = document.createElement('div');
        displayRegion.appendChild(this.#textdisplay);
    }

    update() {
        this.#textarea.setAttribute('placeholder', this.placeholder_text);

        let paragraphs = this.#textarea.value.trim().split("\n\n");
        if (paragraphs[0] === "") {
            paragraphs = [this.placeholder_text];
        }

        this.#textdisplay.replaceChildren();
        for (let paragraph of paragraphs) {
            const p = document.createElement('p');
            p.textContent = paragraph;
            this.#textdisplay.appendChild(p);
        }
    }
}
customElements.define('editable-textbox', EditableTextbox);

class EditableTickboxSet extends EditableComponent {
    static observedAttributes = ['num_boxes', 'default_num_tickable_boxes'];
    num_boxes = 12;
    default_num_tickable_boxes = 6;

    #numberInput;
    #boxContainer;

    setup(editingRegion, displayRegion) {
        this.#numberInput = document.createElement('input');
        this.#numberInput.setAttribute('type', 'number');
        this.#numberInput.setAttribute('min', 1);
        editingRegion.appendChild(this.#numberInput);

        this.#boxContainer = document.createElement('div');
        this.#boxContainer.id = 'tickbox-container';
        displayRegion.appendChild(this.#boxContainer);
    }

    update() {
        this.#numberInput.setAttribute('max', this.num_boxes);

        let numTickableBoxes = parseInt(this.#numberInput.value);
        if (numTickableBoxes < 1) numTickableBoxes = 1;
        if (numTickableBoxes > this.num_boxes) numTickableBoxes = this.num_boxes;
        if (isNaN(numTickableBoxes)) numTickableBoxes = this.default_num_tickable_boxes;
        this.#numberInput.value = numTickableBoxes;

        this.#boxContainer.replaceChildren();
        let i = 0;
        for (; i < numTickableBoxes; i++) {
            const box = document.createElement('div');
            box.classList.add('tickable')
            this.#boxContainer.appendChild(box);
        }
        for (; i < this.num_boxes; i++) {
            const box = document.createElement('div');
            box.classList.add('untickable');
            this.#boxContainer.appendChild(box);
        }
    }
}
EditableTickboxSet.prototype.stylesheet = new CSSStyleSheet();
EditableTickboxSet.prototype.stylesheet.replace(`
    #tickbox-container {
        display: flex;
        flex-wrap: nowrap;
        gap: 2px;

        width: 100%;
        height: 20px;
    }

    #tickbox-container > * {
        flex-grow: 1;
        border-width: 1px;
        border-color: black;
        border-radius: 4px;
    }
    
    .tickable {
        border-style: solid;
    }
    
    .untickable {
        border-style: dashed;
    }
`);
customElements.define('editable-tickboxset', EditableTickboxSet);
