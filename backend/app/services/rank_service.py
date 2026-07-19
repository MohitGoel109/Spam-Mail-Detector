RANK_THRESHOLDS = [
    (0, "Novice Hunter"),
    (5, "Trainee Slayer"),
    (15, "Spam Slayer"),
    (40, "Phishing Hunter"),
    (100, "Threat Warden"),
    (250, "Shadow Guardian"),
    (500, "Legendary Sentinel"),
]


def get_rank_title(scan_count: int) -> str:
    title = RANK_THRESHOLDS[0][1]
    for threshold, name in RANK_THRESHOLDS:
        if scan_count >= threshold:
            title = name
        else:
            break
    return title
