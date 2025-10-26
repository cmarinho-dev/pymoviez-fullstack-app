## HOW TO BUILD THIS APPLICATION

### 1. SETUP & INSTALLATION:
    Open your terminal or command prompt and install the necessary libraries.

    pip install pywebview
    pip install pyinstaller

### 2. FILE STRUCTURE:
    Make sure this Python script (e.g., app.py) is in the SAME folder as your
    web files:
    - index.html
    - style.css
    - script.js

### 3. CREATE THE .EXE FILE:
    Navigate to your project folder in the terminal and run the following
    command. This command bundles everything into a single executable file.

    pyinstaller --onefile --windowed --add-data "index.html:." --add-data "style.css:." --add-data "script.js:." app.py

    COMMAND BREAKDOWN:
    --onefile   : Creates a single .exe file.
    --windowed  : Hides the black command prompt window when your app runs.
    --add-data  : Includes your web files in the application bundle.
    app.py      : The name of this Python script.

### 4. RUN YOUR APPLICATION:
    After the command finishes, look inside the newly created 'dist' folder.
    You will find your 'app.exe' file there. You can now run it.

