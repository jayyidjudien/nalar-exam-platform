/**
 * NALAR Examination Platform — Google Apps Script Backend
 *
 * Cara Setup:
 * 1. Buka Google Sheets baru (atau yang sudah ada), lalu klik Extensions -> Apps Script.
 * 2. Hapus kode default, tempel seluruh isi file ini, lalu simpan.
 * 3. Buka Project Settings (ikon roda gigi) -> Script Properties -> Add script property:
 *    - Key: NALAR_API_SECRET
 *    - Value: (isi string acak yang kuat, sama dengan APPS_SCRIPT_SECRET di Vercel)
 *    - Opsional: NALAR_DRIVE_FOLDER_ID (ID folder Google Drive privat untuk file audio)
 * 4. Klik Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Salin URL Web App (https://script.google.com/macros/s/.../exec) ke:
 *    - Environment variable APPS_SCRIPT_URL di Vercel, ATAU
 *    - Menu Pengaturan di Panel Admin NALAR.
 */

var SHEET_HEADERS = {
  Users: ["user_id", "name", "username", "email", "password_hash", "role", "status", "created_at", "updated_at"],
  Exams: ["exam_id", "title", "description", "instructions", "start_at", "end_at", "duration_minutes", "status", "publish_results", "show_discussion", "shuffle_questions", "passing_score", "created_at", "updated_at"],
  Questions: ["question_id", "exam_id", "type", "question_text", "media_id", "image_url", "correct_option_id", "weight", "order", "active", "explanation", "created_at"],
  Options: ["option_id", "question_id", "option_text", "option_order"],
  Attempts: ["attempt_id", "exam_id", "user_id", "started_at", "deadline_at", "status", "submitted_at", "question_order_json"],
  Answers: ["answer_id", "attempt_id", "question_id", "answer_value", "saved_at", "manual_score", "manual_note", "graded_by", "graded_at"],
  AudioCounters: ["attempt_id", "question_id", "play_count", "last_played_at"],
  Results: ["result_id", "attempt_id", "exam_id", "user_id", "correct_count", "wrong_count", "empty_count", "auto_score", "manual_score", "max_score", "final_score", "status", "calculated_at"],
  AudioMedia: ["audio_id", "drive_file_id", "file_name", "mime_type", "size_bytes", "duration_seconds", "external_url", "uploaded_at"],
  ActivityLogs: ["log_id", "actor_id", "actor_name", "actor_role", "action", "object_type", "object_id", "detail", "server_timestamp"],
  Settings: ["key", "value"]
};

function getApiSecret_() {
  return PropertiesService.getScriptProperties().getProperty("NALAR_API_SECRET") || "";
}

function doGet() {
  return jsonResponse_({
    ok: true,
    service: "NALAR Google Apps Script Backend",
    status: "ready",
    server_time: new Date().toISOString()
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var configuredSecret = getApiSecret_();
    if (configuredSecret && payload.secret !== configuredSecret) {
      return jsonResponse_({ ok: false, error: "Unauthorized: secret tidak valid" });
    }

    var action = payload.action || "";
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === "ping") {
      ensureAllSheets_(ss);
      return jsonResponse_({
        ok: true,
        spreadsheet_name: ss.getName(),
        spreadsheet_id: ss.getId(),
        sheets: Object.keys(SHEET_HEADERS),
        server_time: new Date().toISOString()
      });
    }

    if (action === "init_sheets") {
      ensureAllSheets_(ss);
      return jsonResponse_({ ok: true, message: "Seluruh tab Google Sheets siap." });
    }

    if (action === "sync_save") {
      ensureAllSheets_(ss);
      saveFullStateToSheets_(ss, payload.data || {});
      return jsonResponse_({ ok: true, saved_at: new Date().toISOString() });
    }

    if (action === "sync_load") {
      ensureAllSheets_(ss);
      var data = loadFullStateFromSheets_(ss);
      return jsonResponse_({ ok: true, data: data });
    }

    if (action === "upload_audio") {
      var folderId = payload.folder_id || PropertiesService.getScriptProperties().getProperty("NALAR_DRIVE_FOLDER_ID") || "";
      var bytes = Utilities.base64Decode(payload.data_base64 || "");
      var blob = Utilities.newBlob(bytes, payload.mime_type || "audio/mpeg", payload.file_name || "audio.mp3");
      var file = folderId ? DriveApp.getFolderById(folderId).createFile(blob) : DriveApp.createFile(blob);
      // Pastikan tidak dibagikan ke publik
      file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      return jsonResponse_({
        ok: true,
        drive_file_id: file.getId(),
        file_name: file.getName(),
        size_bytes: file.getSize()
      });
    }

    if (action === "get_audio") {
      var driveFile = DriveApp.getFileById(payload.drive_file_id);
      var fileBlob = driveFile.getBlob();
      return jsonResponse_({
        ok: true,
        mime_type: fileBlob.getContentType(),
        data_base64: Utilities.base64Encode(fileBlob.getBytes())
      });
    }

    return jsonResponse_({ ok: false, error: "Action tidak dikenal: " + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

function ensureAllSheets_(ss) {
  var names = Object.keys(SHEET_HEADERS);
  for (var i = 0; i < names.length; i++) {
    var name = names[i];
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, SHEET_HEADERS[name].length).setValues([SHEET_HEADERS[name]]);
      sheet.getRange(1, 1, 1, SHEET_HEADERS[name].length).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }
  }
}

function writeSheetTable_(ss, sheetName, rows) {
  var headers = SHEET_HEADERS[sheetName];
  var sheet = ss.getSheetByName(sheetName);
  sheet.clearContents();
  var values = [headers];
  for (var i = 0; i < rows.length; i++) {
    values.push(rows[i]);
  }
  sheet.getRange(1, 1, values.length, headers.length).setValues(values);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
}

function saveFullStateToSheets_(ss, db) {
  writeSheetTable_(ss, "Users", (db.users || []).map(function (u) {
    return [u.user_id, u.name, u.username, u.email || "", u.password_hash, u.role, u.status, u.created_at, u.updated_at];
  }));

  writeSheetTable_(ss, "Exams", (db.exams || []).map(function (e) {
    return [e.exam_id, e.title, e.description || "", e.instructions || "", e.start_at, e.end_at, e.duration_minutes, e.status, Boolean(e.publish_results), Boolean(e.show_discussion), Boolean(e.shuffle_questions), e.passing_score, e.created_at, e.updated_at];
  }));

  writeSheetTable_(ss, "Questions", (db.questions || []).map(function (q) {
    return [q.question_id, q.exam_id, q.type, q.question_text, q.media_id || "", q.image_url || "", q.correct_option_id || "", q.weight, q.order, Boolean(q.active), q.explanation || "", q.created_at];
  }));

  writeSheetTable_(ss, "Options", (db.options || []).map(function (o) {
    return [o.option_id, o.question_id, o.option_text, o.option_order];
  }));

  writeSheetTable_(ss, "Attempts", (db.attempts || []).map(function (a) {
    return [a.attempt_id, a.exam_id, a.user_id, a.started_at, a.deadline_at, a.status, a.submitted_at || "", JSON.stringify(a.question_order || [])];
  }));

  writeSheetTable_(ss, "Answers", (db.answers || []).map(function (a) {
    return [a.answer_id, a.attempt_id, a.question_id, a.answer_value, a.saved_at, a.manual_score === null ? "" : a.manual_score, a.manual_note || "", a.graded_by || "", a.graded_at || ""];
  }));

  writeSheetTable_(ss, "AudioCounters", (db.audio_counters || []).map(function (c) {
    return [c.attempt_id, c.question_id, c.play_count, c.last_played_at];
  }));

  writeSheetTable_(ss, "Results", (db.results || []).map(function (r) {
    return [r.result_id, r.attempt_id, r.exam_id, r.user_id, r.correct_count, r.wrong_count, r.empty_count, r.auto_score, r.manual_score, r.max_score, r.final_score, r.status, r.calculated_at];
  }));

  writeSheetTable_(ss, "AudioMedia", (db.audio_media || []).map(function (m) {
    return [m.audio_id, m.drive_file_id, m.file_name, m.mime_type, m.size_bytes, m.duration_seconds, m.external_url || "", m.uploaded_at];
  }));

  writeSheetTable_(ss, "ActivityLogs", (db.activity_logs || []).slice(0, 200).map(function (l) {
    return [l.log_id, l.actor_id, l.actor_name, l.actor_role, l.action, l.object_type, l.object_id, l.detail, l.server_timestamp];
  }));

  var settingsObj = db.settings || {};
  var settingsRows = Object.keys(settingsObj).map(function (k) {
    return [k, String(settingsObj[k])];
  });
  writeSheetTable_(ss, "Settings", settingsRows);
}

function readSheetObjects_(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var out = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      obj[headers[c]] = values[r][c];
    }
    out.push(obj);
  }
  return out;
}

function loadFullStateFromSheets_(ss) {
  var users = readSheetObjects_(ss, "Users").map(function (u) {
    return {
      user_id: String(u.user_id),
      name: String(u.name),
      username: String(u.username),
      email: u.email ? String(u.email) : undefined,
      password_hash: String(u.password_hash),
      role: String(u.role),
      status: String(u.status),
      created_at: String(u.created_at),
      updated_at: String(u.updated_at)
    };
  });

  if (users.length === 0) {
    return null;
  }

  var exams = readSheetObjects_(ss, "Exams").map(function (e) {
    return {
      exam_id: String(e.exam_id),
      title: String(e.title),
      description: String(e.description || ""),
      instructions: String(e.instructions || ""),
      start_at: String(e.start_at),
      end_at: String(e.end_at),
      duration_minutes: Number(e.duration_minutes),
      status: String(e.status),
      publish_results: e.publish_results === true || e.publish_results === "TRUE",
      show_discussion: e.show_discussion === true || e.show_discussion === "TRUE",
      shuffle_questions: e.shuffle_questions === true || e.shuffle_questions === "TRUE",
      passing_score: Number(e.passing_score || 70),
      created_at: String(e.created_at),
      updated_at: String(e.updated_at)
    };
  });

  var questions = readSheetObjects_(ss, "Questions").map(function (q) {
    return {
      question_id: String(q.question_id),
      exam_id: String(q.exam_id),
      type: String(q.type),
      question_text: String(q.question_text),
      media_id: q.media_id ? String(q.media_id) : null,
      image_url: q.image_url ? String(q.image_url) : null,
      correct_option_id: q.correct_option_id ? String(q.correct_option_id) : null,
      weight: Number(q.weight),
      order: Number(q.order),
      active: q.active === true || q.active === "TRUE",
      explanation: q.explanation ? String(q.explanation) : undefined,
      created_at: String(q.created_at)
    };
  });

  var options = readSheetObjects_(ss, "Options").map(function (o) {
    return {
      option_id: String(o.option_id),
      question_id: String(o.question_id),
      option_text: String(o.option_text),
      option_order: Number(o.option_order)
    };
  });

  var attempts = readSheetObjects_(ss, "Attempts").map(function (a) {
    return {
      attempt_id: String(a.attempt_id),
      exam_id: String(a.exam_id),
      user_id: String(a.user_id),
      started_at: String(a.started_at),
      deadline_at: String(a.deadline_at),
      status: String(a.status),
      submitted_at: a.submitted_at ? String(a.submitted_at) : null,
      question_order: JSON.parse(String(a.question_order_json || "[]"))
    };
  });

  var answers = readSheetObjects_(ss, "Answers").map(function (a) {
    return {
      answer_id: String(a.answer_id),
      attempt_id: String(a.attempt_id),
      question_id: String(a.question_id),
      answer_value: String(a.answer_value || ""),
      saved_at: String(a.saved_at),
      manual_score: a.manual_score === "" || a.manual_score === null ? null : Number(a.manual_score),
      manual_note: a.manual_note ? String(a.manual_note) : null,
      graded_by: a.graded_by ? String(a.graded_by) : null,
      graded_at: a.graded_at ? String(a.graded_at) : null
    };
  });

  var audio_counters = readSheetObjects_(ss, "AudioCounters").map(function (c) {
    return {
      attempt_id: String(c.attempt_id),
      question_id: String(c.question_id),
      play_count: Number(c.play_count),
      last_played_at: String(c.last_played_at)
    };
  });

  var results = readSheetObjects_(ss, "Results").map(function (r) {
    return {
      result_id: String(r.result_id),
      attempt_id: String(r.attempt_id),
      exam_id: String(r.exam_id),
      user_id: String(r.user_id),
      correct_count: Number(r.correct_count),
      wrong_count: Number(r.wrong_count),
      empty_count: Number(r.empty_count),
      auto_score: Number(r.auto_score),
      manual_score: Number(r.manual_score),
      max_score: Number(r.max_score),
      final_score: Number(r.final_score),
      status: String(r.status),
      calculated_at: String(r.calculated_at)
    };
  });

  var audio_media = readSheetObjects_(ss, "AudioMedia").map(function (m) {
    return {
      audio_id: String(m.audio_id),
      drive_file_id: String(m.drive_file_id),
      file_name: String(m.file_name),
      mime_type: String(m.mime_type),
      size_bytes: Number(m.size_bytes),
      duration_seconds: Number(m.duration_seconds),
      external_url: m.external_url ? String(m.external_url) : undefined,
      uploaded_at: String(m.uploaded_at)
    };
  });

  var activity_logs = readSheetObjects_(ss, "ActivityLogs").map(function (l) {
    return {
      log_id: String(l.log_id),
      actor_id: String(l.actor_id),
      actor_name: String(l.actor_name),
      actor_role: String(l.actor_role),
      action: String(l.action),
      object_type: String(l.object_type),
      object_id: String(l.object_id),
      detail: String(l.detail),
      server_timestamp: String(l.server_timestamp)
    };
  });

  var settingsRows = readSheetObjects_(ss, "Settings");
  var settings = {};
  for (var i = 0; i < settingsRows.length; i++) {
    settings[settingsRows[i].key] = settingsRows[i].value;
  }

  return {
    users: users,
    exams: exams,
    questions: questions,
    options: options,
    attempts: attempts,
    answers: answers,
    audio_counters: audio_counters,
    results: results,
    audio_media: audio_media,
    activity_logs: activity_logs,
    settings: {
      institution_name: settings.institution_name || "NALAR Examination Platform",
      platform_subtitle: settings.platform_subtitle || "Sistem Ujian Online Terintegrasi",
      default_max_audio_plays: Number(settings.default_max_audio_plays || 2),
      autosave_interval_seconds: Number(settings.autosave_interval_seconds || 15),
      apps_script_url: settings.apps_script_url || ""
    }
  };
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
