package com.learnify.controller;

import com.learnify.dto.CompilerRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api")
public class CompilerController {

    private static final String TEMP_RUNS_DIR;
    static {
        if (new File("backend").exists()) {
            TEMP_RUNS_DIR = "backend/temp_runs";
        } else {
            TEMP_RUNS_DIR = "temp_runs";
        }
    }

    @PostMapping("/compiler/run")
    public ResponseEntity<Map<String, Object>> runCode(@RequestBody CompilerRequest req, HttpSession session) {
        Map<String, Object> response = new HashMap<>();

        // Validate user session
        String userId = (String) session.getAttribute("userId");
        if (userId == null) {
            response.put("error", "Unauthorized.");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        String language = req.getLanguage();
        String code = req.getCode();

        if (language == null || language.trim().isEmpty() || code == null || code.trim().isEmpty()) {
            response.put("error", "Language and code are required.");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        // Generate unique folder name
        String runId = "_" + UUID.randomUUID().toString().replaceAll("-", "").substring(0, 9);
        Path runDir = Paths.get(TEMP_RUNS_DIR, runId);

        try {
            Files.createDirectories(runDir);
        } catch (IOException e) {
            response.put("error", "Failed to initialize compiler environment.");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }

        String fileName = "";
        List<String> compileCmd = null;
        List<String> executeCmd = null;

        String absoluteRunDir = runDir.toAbsolutePath().toString();

        switch (language.toLowerCase()) {
            case "python":
                fileName = "main.py";
                executeCmd = List.of("python", runDir.resolve("main.py").toAbsolutePath().toString());
                break;
            case "c":
                fileName = "main.c";
                String binPathC = runDir.resolve("main.exe").toAbsolutePath().toString();
                compileCmd = List.of("gcc", runDir.resolve("main.c").toAbsolutePath().toString(), "-o", binPathC);
                executeCmd = List.of(binPathC);
                break;
            case "cpp":
                fileName = "main.cpp";
                String binPathCpp = runDir.resolve("main.exe").toAbsolutePath().toString();
                compileCmd = List.of("g++", runDir.resolve("main.cpp").toAbsolutePath().toString(), "-o", binPathCpp);
                executeCmd = List.of(binPathCpp);
                break;
            case "java":
                fileName = "Main.java";
                compileCmd = List.of("javac", runDir.resolve("Main.java").toAbsolutePath().toString());
                executeCmd = List.of("java", "-cp", absoluteRunDir, "Main");
                break;
            default:
                cleanup(runDir);
                response.put("error", "Unsupported compiler language.");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        try {
            // Write code to file
            Path filePath = runDir.resolve(fileName);
            Files.writeString(filePath, code);

            // Handle compilation if necessary
            if (compileCmd != null) {
                ProcessResult compileResult = runProcess(compileCmd, absoluteRunDir, 5);
                if (compileResult.getExitCode() != 0) {
                    cleanup(runDir);
                    Map<String, Object> runMap = new HashMap<>();
                    runMap.put("stderr", compileResult.getStderr() != null && !compileResult.getStderr().isEmpty()
                            ? compileResult.getStderr() : compileResult.getStdout());
                    response.put("run", runMap);
                    return ResponseEntity.ok(response);
                }
            }

            // Execute the code
            ProcessResult executeResult = runProcess(executeCmd, absoluteRunDir, 5);
            cleanup(runDir);

            Map<String, Object> runMap = new HashMap<>();
            if (executeResult.isTimeout()) {
                runMap.put("stderr", "Execution Timeout: Program terminated after exceeding 5 seconds.");
            } else {
                runMap.put("stdout", executeResult.getStdout());
                runMap.put("stderr", executeResult.getStderr());
            }

            response.put("run", runMap);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            cleanup(runDir);
            response.put("error", "Compiler execution error: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    private ProcessResult runProcess(List<String> command, String workingDir, int timeoutSeconds) throws Exception {
        ProcessBuilder pb = new ProcessBuilder(command);
        pb.directory(new File(workingDir));

        Process process = pb.start();

        StreamGobbler outputGobbler = new StreamGobbler(process.getInputStream());
        StreamGobbler errorGobbler = new StreamGobbler(process.getErrorStream());

        Thread outThread = new Thread(outputGobbler);
        Thread errThread = new Thread(errorGobbler);

        outThread.start();
        errThread.start();

        boolean finished = process.waitFor(timeoutSeconds, TimeUnit.SECONDS);

        if (!finished) {
            process.destroyForcibly();
            outThread.join(500);
            errThread.join(500);
            return new ProcessResult(true, 143, "", "Timeout");
        }

        outThread.join(1000);
        errThread.join(1000);

        return new ProcessResult(false, process.exitValue(), outputGobbler.getResult(), errorGobbler.getResult());
    }

    private void cleanup(Path runDir) {
        try {
            if (Files.exists(runDir)) {
                Files.walk(runDir)
                        .sorted(Comparator.reverseOrder())
                        .map(Path::toFile)
                        .forEach(File::delete);
            }
        } catch (IOException e) {
            System.err.println("Clean up compilation runs folder error: " + e.getMessage());
        }
    }

    private static class StreamGobbler implements Runnable {
        private final InputStream is;
        private final StringBuilder sb = new StringBuilder();

        public StreamGobbler(InputStream is) {
            this.is = is;
        }

        @Override
        public void run() {
            try (BufferedReader br = new BufferedReader(new InputStreamReader(is))) {
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line).append("\n");
                }
            } catch (IOException e) {
                // ignore
            }
        }

        public String getResult() {
            // Trim trailing newline if present, but keep original structure
            String res = sb.toString();
            return res.endsWith("\n") ? res.substring(0, res.length() - 1) : res;
        }
    }

    private static class ProcessResult {
        private final boolean timeout;
        private final int exitCode;
        private final String stdout;
        private final String stderr;

        public ProcessResult(boolean timeout, int exitCode, String stdout, String stderr) {
            this.timeout = timeout;
            this.exitCode = exitCode;
            this.stdout = stdout;
            this.stderr = stderr;
        }

        public boolean isTimeout() { return timeout; }
        public int getExitCode() { return exitCode; }
        public String getStdout() { return stdout; }
        public String getStderr() { return stderr; }
    }
}
