<?php
header('Content-Type: text/plain');

$dirs = [
    'Actual' => '.',
    'Padre (public_html?)' => '..',
    'Abuelo (home?)' => '../..'
];

foreach ($dirs as $label => $path) {
    echo "--- $label: $path ---\n";
    $realpath = realpath($path);
    echo "Ruta Real: $realpath\n";
    
    if ($realpath) {
        $perms = fileperms($realpath);
        echo "Permisos: " . substr(sprintf('%o', $perms), -4) . "\n";
        echo "Dueño (UID): " . fileowner($realpath) . "\n";
        echo "Grupo (GID): " . filegroup($realpath) . "\n";
        
        echo "Legible: " . (is_readable($realpath) ? 'SI' : 'NO') . "\n";
        echo "Escribible: " . (is_writable($realpath) ? 'SI' : 'NO') . "\n";
        echo "Ejecutable: " . (is_executable($realpath) ? 'SI' : 'NO') . "\n";
        
        echo "Contenidos:\n";
        $files = scandir($realpath);
        foreach ($files as $file) {
            if ($file === '.' || $file === '..') continue;
            $fpath = $realpath . '/' . $file;
            $fperms = fileperms($fpath);
            echo "  " . substr(sprintf('%o', $fperms), -4) . " $file\n";
        }
    } else {
        echo "Ruta no encontrada.\n";
    }
    echo "\n";
}
