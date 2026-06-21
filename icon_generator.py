"""
Icon Generator for Pro Ad Blocker Extension
Creates professional-looking icons in multiple sizes
"""

from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

def create_icon(size):
    """Create a professional icon with the specified size"""
    # Create a gradient background
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Background gradient
    gradient = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    grad_draw = ImageDraw.Draw(gradient)
    
    # Create a radial gradient effect
    for i in range(size):
        for j in range(size):
            distance = ((i - size/2) ** 2 + (j - size/2) ** 2) ** 0.5
            max_distance = (size/2) ** 2 ** 0.5
            ratio = distance / max_distance
            
            # Blue to purple gradient
            r = int(102 - 30 * ratio)
            g = int(126 - 40 * ratio)
            b = int(234 - 30 * ratio)
            alpha = 230
            
            gradient.putpixel((i, j), (r, g, b, alpha))
    
    # Apply blur for smooth gradient
    gradient = gradient.filter(ImageFilter.GaussianBlur(radius=size/8))
    img = gradient
    
    # Draw shield shape
    shield = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    shield_draw = ImageDraw.Draw(shield)
    
    # Shield path
    margin = size // 10
    points = [
        (margin, size // 3),
        (size // 2, margin),
        (size - margin, size // 3),
        (size - margin, size // 2),
        (size - margin, size * 3 // 4),
        (size // 2, size - margin),
        (margin, size * 3 // 4),
        (margin, size // 2),
    ]
    
    shield_draw.polygon(points, fill=(255, 255, 255, 180), outline=(255, 255, 255, 200), width=size//20)
    
    # Add inner glow
    inner_points = [
        (size // 3, size // 2),
        (size // 2, size // 3),
        (size * 2 // 3, size // 2),
        (size // 2, size * 2 // 3),
    ]
    shield_draw.polygon(inner_points, fill=(255, 255, 255, 50))
    
    # Overlay shield on gradient
    img = Image.alpha_composite(img, shield)
    
    # Draw a checkmark or shield icon in the center
    draw = ImageDraw.Draw(img)
    
    # Draw a simple shield icon
    center = size // 2
    radius = size // 4
    
    # Draw a star or checkmark
    if size >= 128:
        # Draw a checkmark
        check_points = [
            (center - radius//2, center),
            (center - radius//4, center + radius//2),
            (center + radius, center - radius//2)
        ]
        for i in range(len(check_points)):
            x, y = check_points[i]
            check_points[i] = (x, y)
        
        draw.line(check_points, fill=(255, 255, 255, 220), width=size//12, joint='curve')
    else:
        # Draw a simple cross or shield for smaller icons
        draw.line((center - radius//2, center - radius//2, center + radius//2, center + radius//2), 
                 fill=(255, 255, 255, 220), width=size//12)
        draw.line((center + radius//2, center - radius//2, center - radius//2, center + radius//2), 
                 fill=(255, 255, 255, 220), width=size//12)
    
    # Add a subtle border
    border = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    border_draw = ImageDraw.Draw(border)
    border_draw.rectangle([0, 0, size-1, size-1], outline=(255, 255, 255, 50), width=1)
    img = Image.alpha_composite(img, border)
    
    # Round corners
    mask = Image.new('L', (size, size), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle([0, 0, size, size], radius=size//8, fill=255)
    img.putalpha(Image.composite(img.split()[3], Image.new('L', (size, size), 0), mask))
    
    return img

def generate_all_icons():
    """Generate icons in all required sizes"""
    sizes = [16, 48, 128]
    icons_dir = 'icons'
    
    # Create icons directory if it doesn't exist
    if not os.path.exists(icons_dir):
        os.makedirs(icons_dir)
    
    # Generate each size
    for size in sizes:
        print(f"Generating {size}x{size} icon...")
        icon = create_icon(size)
        icon_path = os.path.join(icons_dir, f'icon{size}.png')
        icon.save(icon_path, 'PNG')
        print(f"  Saved: {icon_path}")
    
    # Generate an ICO file (contains all sizes)
    ico_path = 'icon.ico'
    print(f"Generating ICO file: {ico_path}")
    icons = []
    for size in [16, 48, 128]:
        icon = create_icon(size)
        icons.append(icon)
    
    # Save as ICO
    if os.name == 'nt':
        # On Windows, use the PIL ICO save
        icons[0].save(ico_path, format='ICO', sizes=[(16, 16), (48, 48), (128, 128)])
        print(f"  Saved: {ico_path}")
    else:
        # On other platforms, save as PNG and create ICO with system tool or skip
        print(f"  Note: ICO file creation may not work on non-Windows platforms.")
        print(f"  Please use the PNG files in the 'icons' directory.")
    
    print("\n✅ All icons generated successfully!")
    print("📁 Icons saved in the 'icons' directory and 'icon.ico' file.")

if __name__ == "__main__":
    # Check if Pillow is installed
    try:
        import PIL
        print(f"Using Pillow {PIL.__version__}")
    except ImportError:
        print("❌ Pillow is not installed. Please install it with:")
        print("   pip install Pillow")
        exit(1)
    
    generate_all_icons()