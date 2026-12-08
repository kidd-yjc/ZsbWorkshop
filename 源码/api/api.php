<?php
/**
 * 升本工坊 · 进度云同步（可选）
 * -------------------------------------------------
 * 接口：
 *   GET  api.php?action=load&key=xxxx      取回该 key 的状态 JSON
 *   POST api.php?action=save&key=xxxx      请求体为该状态 JSON，覆盖保存
 *   GET  api.php?action=ping               健康检查
 *
 * 存储：api/data/<key>.json（每份一份文件，最大 1MB）
 * key 只允许 6-64 位字母数字下划线，防止路径穿越。
 * 不需要数据库，把整个目录丢到支持 PHP 7.4+ 的空间即可。
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

// 允许跨域（把站点放到别的域名下、页面在 file:// 调试时会用到）
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

const MAX_BYTES = 1048576; // 1MB

function out($code, $payload) {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0755, true);
}
if (!is_dir($dataDir) || !is_writable($dataDir)) {
    out(500, ['ok' => false, 'error' => 'data 目录不可写，请给 api/data 755 权限']);
}

$action = isset($_GET['action']) ? $_GET['action'] : '';
$key    = isset($_GET['key']) ? $_GET['key'] : '';

if ($action === 'ping') {
    out(200, ['ok' => true, 'time' => date('c'), 'php' => PHP_VERSION]);
}

if (!preg_match('/^[A-Za-z0-9_-]{6,64}$/', $key)) {
    out(400, ['ok' => false, 'error' => 'key 不合法（6-64 位字母数字）']);
}

$file = $dataDir . '/' . $key . '.json';

if ($action === 'load') {
    if (!is_file($file)) {
        out(404, ['ok' => false, 'error' => '还没有这份记录']);
    }
    $raw = file_get_contents($file);
    $state = json_decode($raw, true);
    if ($state === null) {
        out(500, ['ok' => false, 'error' => '存储文件损坏']);
    }
    out(200, ['ok' => true, 'updated' => date('c', filemtime($file)), 'state' => $state]);
}

if ($action === 'save') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        out(405, ['ok' => false, 'error' => '请用 POST 保存']);
    }
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        out(400, ['ok' => false, 'error' => '请求体为空']);
    }
    if (strlen($raw) > MAX_BYTES) {
        out(413, ['ok' => false, 'error' => '数据超过 1MB']);
    }
    $state = json_decode($raw, true);
    if (!is_array($state)) {
        out(400, ['ok' => false, 'error' => '不是合法 JSON 对象']);
    }
    // 只接受本站状态结构里的字段，别的一律丢弃
    $allow = ['examDate', 'mastery', 'mistakes', 'checkin', 'pomo'];
    $clean = [];
    foreach ($allow as $k) {
        if (array_key_exists($k, $state)) { $clean[$k] = $state[$k]; }
    }
    if (!$clean) {
        out(400, ['ok' => false, 'error' => '没有可保存的字段']);
    }
    $json = json_encode($clean, JSON_UNESCAPED_UNICODE);
    if (@file_put_contents($file, $json, LOCK_EX) === false) {
        out(500, ['ok' => false, 'error' => '写入失败']);
    }
    out(200, ['ok' => true, 'bytes' => strlen($json), 'updated' => date('c')]);
}

out(400, ['ok' => false, 'error' => '未知 action，用 load / save / ping']);