@shared-server
Feature: The server stores a batch only when every change in it is well formed

  @violation @sync
  Scenario Outline: One bad change refuses the whole batch with 400, and nothing is stored: <bad change>
    When the phone sends a good change, then a change with <bad change>, then another good change
    Then the server answers 400
    And the server has stored none of the three changes

    Examples:
      | bad change                                         |
      | a change_id that is not a UUID: "not-a-uuid"       |
      | a change_id in capitals                            |
      | a change_id with "id:" before it                   |
      | a record_id in a list                              |
      | a device_id that is not a UUID: "1234"             |
      | a record_id that is not a UUID: one digit too long |
      | a record_id that is the number 7                   |
      | an empty record_type                               |
      | a record_type of 65 characters                     |
      | a record_type that is a list: ["note"]             |
      | an empty field                                     |
      | a field of 65 characters                           |
      | a field that is null                               |
      | a clock that is a date: "2026-12-13T10:00:00Z"     |
      | a clock with no device id                          |
      | a clock in a list                                  |
      | a clock of another Device                          |
      | no clock                                           |
      | a value of 65,537 bytes: "x" 65,535 times          |
      | a value of 65,538 bytes in UTF-8: "é" 32,768 times |
      | a value with a NUL character: "Bench\u00005x5"     |
      | a value with a lone surrogate: "Bench \ud83d"      |
      | a NUL character deep in a value                    |
      | a lone surrogate deep in a value                   |
      | a NUL character in a key of a value                |
      | a lone surrogate in a key of a value               |
      | a record_type with a NUL character                 |
      | a field with a lone surrogate                      |
      | a change that is the text "text=Bench"             |
      | a change that is null                              |

  @limit @sync
  Scenario: The server takes a record_type and a field of 64 characters, and a value of 65,536 bytes
    Given the laptop has read the log to its end
    When the phone sends a change with a record_type and a field of 64 characters, and a value of 65,536 bytes
    Then the server stores the change as it was sent

  @limit @sync
  Scenario: The server takes a value with an emoji, other control characters and a surrogate pair
    Given the laptop has read the log to its end
    When the phone sends a change with the value {"set 😀": ["\u0001\t\n", "\ud83d\ude00"]}
    Then the server stores the change as it was sent

  @limit @sync
  Scenario: The server refuses a batch of 501 changes with 400, and stores nothing
    When the phone sends a batch of 501 changes
    Then the server answers 400
    And the server has stored none of the 501 changes

  @violation @sync
  Scenario: The server refuses a batch with a value nested 20,000 lists deep with 400, and stores nothing
    When the phone sends a good change, then a change whose value is nested 20,000 lists deep
    Then the server answers 400
    And the server has stored none of the two changes

  @violation @sync
  Scenario Outline: The server answers 400 to a request that is not well formed: <request>
    When the phone sends the request <body>
    Then the server answers 400

    Examples:
      | request                          | body                                                                                               |
      | a body that is not JSON          | deviceId=1                                                                                         |
      | a request with no changes list   | {"deviceId":"0193b3a0-0000-7000-8000-000000000001","since":0}                                      |
      | a deviceId that is not a UUID    | {"deviceId":"x","since":0,"changes":[]}                                                            |
      | a negative since                 | {"deviceId":"0193b3a0-0000-7000-8000-000000000001","since":-1,"changes":[]}                        |
      | a since that is not whole        | {"deviceId":"0193b3a0-0000-7000-8000-000000000001","since":1.5,"changes":[]}                       |
      | a since that is text             | {"deviceId":"0193b3a0-0000-7000-8000-000000000001","since":"0","changes":[]}                       |
      | a changeLogId that is not a UUID | {"deviceId":"0193b3a0-0000-7000-8000-000000000001","since":0,"changeLogId":"staging","changes":[]} |
