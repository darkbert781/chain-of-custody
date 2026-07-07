import collections 
import collections.abc
from pptx import Presentation
from pptx.util import Inches
import os

def create_presentation():
    prs = Presentation()
    diagrams = [
        ('System Architecture', '01_system_architecture.png'),
        ('Component / Module Diagram', '02_component_module.png'),
        ('Data Flow Diagram', '03_data_flow.png'),
        ('Sequence Diagram', '04_sequence.png')
    ]

    for title, img_filename in diagrams:
        if os.path.exists(img_filename):
            slide_layout = prs.slide_layouts[5] # Title only
            slide = prs.slides.add_slide(slide_layout)
            
            # Set Title
            title_shape = slide.shapes.title
            title_shape.text = title
            
            # Add Image
            # Typical 16:9 layout: 10 inches wide by 5.625 inches high
            # We will center the image
            left = Inches(1)
            top = Inches(1.5)
            height = Inches(5.5) 
            try:
                slide.shapes.add_picture(img_filename, left, top, height=height)
            except Exception as e:
                print(f"Error adding {img_filename}: {e}")
        else:
            print(f"Warning: {img_filename} not found.")

    prs.save('methodology_diagrams.pptx')
    print("Successfully created methodology_diagrams.pptx")

if __name__ == '__main__':
    create_presentation()
